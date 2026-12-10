package be.freenote.config;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.resource.ResourceTransformer;
import org.springframework.web.servlet.resource.ResourceTransformerChain;
import org.springframework.web.servlet.resource.TransformedResource;
import org.springframework.web.util.HtmlUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Réécrit les balises d'aperçu du shell SPA pour la page réellement demandée : canonical et
 * {@code og:url} toujours, titre / description / image quand {@link SeoPageResolver} connaît la page.
 *
 * <p>Le même {@code index.html} sert toutes les routes React : sans ça, chaque page envoyait aux
 * robots un canonical pointant vers l'accueil (pour Google, tout le site était une copie de
 * {@code /}), et chaque lien partagé sur Discord ou WhatsApp affichait l'aperçu de l'accueil. Les
 * balises visées portent l'attribut {@code data-seo-static} ; le front les retire au démarrage pour
 * laisser Helmet poser les siennes.
 */
final class SeoIndexTransformer implements ResourceTransformer {

    /** Chemin « propre » seulement : tout le reste (caractères exotiques, injection) retombe sur /. */
    private static final Pattern SAFE_PATH = Pattern.compile("^/[A-Za-z0-9/_\\-.~%]*$");
    private static final Pattern TITLE = Pattern.compile("<title>[^<]*</title>");

    private final String siteUrl;
    /** Fournisseur paresseux : null dans les tranches de test sans services (aperçu par défaut). */
    private final Supplier<SeoPageResolver> resolver;

    SeoIndexTransformer(String siteUrl, Supplier<SeoPageResolver> resolver) {
        this.siteUrl = siteUrl.endsWith("/") ? siteUrl.substring(0, siteUrl.length() - 1) : siteUrl;
        this.resolver = resolver;
    }

    @Override
    public Resource transform(HttpServletRequest request, Resource resource,
                              ResourceTransformerChain chain) throws IOException {
        Resource resolved = chain.transform(request, resource);
        if (!"index.html".equals(resolved.getFilename())) {
            return resolved;
        }
        String path = canonicalPath(request);
        String html = new String(resolved.getContentAsByteArray(), StandardCharsets.UTF_8);
        String url = siteUrl + path;
        html = replaceTag(html, "link", "rel", "canonical", "href", url);
        html = replaceTag(html, "meta", "property", "og:url", "content", url);

        SeoPageResolver r = resolver.get();
        SeoPageResolver.PageMeta meta = r == null ? null : r.resolve(path);
        if (meta != null) {
            html = TITLE.matcher(html).replaceFirst(Matcher.quoteReplacement("<title>" + escape(meta.title()) + "</title>"));
            html = replaceTag(html, "meta", "name", "description", "content", meta.description());
            html = replaceTag(html, "meta", "property", "og:title", "content", meta.title());
            html = replaceTag(html, "meta", "property", "og:description", "content", meta.description());
            html = replaceTag(html, "meta", "name", "twitter:title", "content", meta.title());
            html = replaceTag(html, "meta", "name", "twitter:description", "content", meta.description());
            if (meta.image() != null && meta.image().startsWith("https://")) {
                html = replaceTag(html, "meta", "property", "og:image", "content", meta.image());
                html = replaceTag(html, "meta", "name", "twitter:image", "content", meta.image());
            }
        }
        return new TransformedResource(resolved, html.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * Remplace la valeur de {@code valueAttr} dans la balise {@code <tag keyAttr="key" valueAttr="…" … data-seo-static>}.
     * Valeur échappée HTML : titres et résumés viennent de la base, stockés BRUTS.
     */
    private static String replaceTag(String html, String tag, String keyAttr, String key, String valueAttr, String value) {
        Pattern p = Pattern.compile("(<" + tag + " " + keyAttr + "=\"" + Pattern.quote(key) + "\" " + valueAttr
                + "=\")[^\"]*(\"[^>]*data-seo-static)");
        return p.matcher(html).replaceFirst(m -> Matcher.quoteReplacement(m.group(1) + escape(value) + m.group(2)));
    }

    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value == null ? "" : value, StandardCharsets.UTF_8.name());
    }

    /** Chemin canonique : sans query, sans slash final ; {@code /index.html} (page d'accueil) → {@code /}. */
    static String canonicalPath(HttpServletRequest request) {
        // L'accueil passe par un forward vers index.html : le chemin d'origine est dans l'attribut.
        Object forwarded = request.getAttribute(RequestDispatcher.FORWARD_REQUEST_URI);
        String path = forwarded instanceof String s ? s : request.getRequestURI();
        if (path == null || path.isEmpty() || "/index.html".equals(path) || !SAFE_PATH.matcher(path).matches()) {
            return "/";
        }
        while (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        return path;
    }
}
