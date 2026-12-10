package be.freenote.config;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.resource.ResourceTransformer;
import org.springframework.web.servlet.resource.ResourceTransformerChain;
import org.springframework.web.servlet.resource.TransformedResource;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Réécrit le {@code <link rel="canonical">} et l'{@code og:url} du shell SPA avec le chemin
 * réellement demandé.
 *
 * <p>Le même {@code index.html} sert toutes les routes React : sans ça, chaque page envoyait aux
 * robots un canonical pointant vers l'accueil — pour Google, tout le site était une copie de
 * {@code /}, et seule l'accueil restait candidate à l'indexation. Les balises visées portent
 * l'attribut {@code data-seo-static} ; le front les retire au démarrage pour laisser Helmet
 * poser les siennes (même valeur, pour les pages qui en déclarent).
 */
final class SeoIndexTransformer implements ResourceTransformer {

    private static final Pattern CANONICAL =
            Pattern.compile("(<link rel=\"canonical\" href=\")[^\"]*(\"[^>]*data-seo-static)");
    private static final Pattern OG_URL =
            Pattern.compile("(<meta property=\"og:url\" content=\")[^\"]*(\"[^>]*data-seo-static)");
    /** Chemin « propre » seulement : tout le reste (caractères exotiques, injection) retombe sur /. */
    private static final Pattern SAFE_PATH = Pattern.compile("^/[A-Za-z0-9/_\\-.~%]*$");

    private final String siteUrl;

    SeoIndexTransformer(String siteUrl) {
        this.siteUrl = siteUrl.endsWith("/") ? siteUrl.substring(0, siteUrl.length() - 1) : siteUrl;
    }

    @Override
    public Resource transform(HttpServletRequest request, Resource resource,
                              ResourceTransformerChain chain) throws IOException {
        Resource resolved = chain.transform(request, resource);
        if (!"index.html".equals(resolved.getFilename())) {
            return resolved;
        }
        String html = new String(resolved.getContentAsByteArray(), StandardCharsets.UTF_8);
        String url = Matcher.quoteReplacement(siteUrl + canonicalPath(request));
        html = CANONICAL.matcher(html).replaceFirst("$1" + url + "$2");
        html = OG_URL.matcher(html).replaceFirst("$1" + url + "$2");
        return new TransformedResource(resolved, html.getBytes(StandardCharsets.UTF_8));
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
