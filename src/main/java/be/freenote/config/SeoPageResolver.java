package be.freenote.config;

import be.freenote.dto.response.GuideResponse;
import be.freenote.dto.response.NewsItem;
import be.freenote.dto.response.PublicCourseResponse;
import be.freenote.dto.response.PublicDocumentStatus;
import be.freenote.dto.response.PublicDocumentSummary;
import be.freenote.service.GuideService;
import be.freenote.service.NewsService;
import be.freenote.service.PublicDocumentService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Titre, description et image de la page demandée, pour le HTML servi aux robots et aux aperçus de
 * liens (Discord, WhatsApp, Messenger n'exécutent pas le JavaScript : sans ça, tout lien partagé
 * montrait l'aperçu de l'accueil).
 *
 * <p>Pages de contenu : lues en base via les MÊMES services publics que les pages anonymes — rien
 * de ce qui sort d'ici n'est plus que ce qu'un visiteur non connecté voit déjà (un document réservé
 * ne donne que son titre, comme {@code /api/public/documents/{id}/status}). Pages fixes :
 * {@code seo/pages.json}, copie des textes FR de l'i18n — un test front vérifie qu'ils restent
 * synchronisés. Toute erreur (inconnu, panne) rend {@code null} : la page garde l'aperçu par défaut.
 */
@Slf4j
@Component
public class SeoPageResolver {

    /** Ce que le HTML annonce pour une page. {@code image} null = l'image par défaut du site. */
    public record PageMeta(String title, String description, String image) {}

    private static final String SUFFIX = " · Freenote";
    private static final int DESCRIPTION_MAX = 160;
    private static final Pattern GUIDE = Pattern.compile("^/guides/([a-z0-9-]{1,120})$");
    private static final Pattern COURSE = Pattern.compile("^/courses/(\\d{1,12})$");
    private static final Pattern DOCUMENT = Pattern.compile("^/documents/(\\d{1,12})$");
    private static final Pattern NEWS = Pattern.compile("^/news/([A-Za-z0-9._-]{1,80})$");
    private static final Pattern TAGS = Pattern.compile("<[^>]*>");
    private static final Pattern SPACES = Pattern.compile("\\s+");

    private final GuideService guideService;
    private final PublicDocumentService publicDocumentService;
    private final NewsService newsService;
    private final Map<String, PageMeta> staticPages;

    public SeoPageResolver(GuideService guideService, PublicDocumentService publicDocumentService,
                           NewsService newsService) {
        this.guideService = guideService;
        this.publicDocumentService = publicDocumentService;
        this.newsService = newsService;
        this.staticPages = loadStaticPages();
    }

    /** {@code path} = chemin canonique (sans query ni slash final). */
    public PageMeta resolve(String path) {
        PageMeta fixed = staticPages.get(path);
        if (fixed != null) {
            return fixed;
        }
        try {
            Matcher m;
            if ((m = GUIDE.matcher(path)).matches()) {
                return guide(m.group(1));
            }
            if ((m = COURSE.matcher(path)).matches()) {
                return course(Long.parseLong(m.group(1)));
            }
            if ((m = DOCUMENT.matcher(path)).matches()) {
                return document(Long.parseLong(m.group(1)));
            }
            if ((m = NEWS.matcher(path)).matches()) {
                return news(m.group(1));
            }
        } catch (RuntimeException e) {
            // Introuvable (404 métier) ou panne : l'aperçu par défaut vaut mieux qu'une page cassée.
            log.debug("Aperçu SEO indisponible pour {} : {}", path, e.getMessage());
        }
        return null;
    }

    private PageMeta guide(String slug) {
        // callerVerified=false : un guide réservé ne livre que ses métadonnées, jamais le Markdown.
        GuideResponse g = guideService.getPublishedBySlug(slug, false);
        String description = g.summary() != null && !g.summary().isBlank()
                ? g.summary()
                : "Guide gratuit pour les étudiants de l'ISFCE, sur Freenote.";
        return new PageMeta(g.title() + SUFFIX, clip(description), null);
    }

    private PageMeta course(long id) {
        PublicCourseResponse c = publicDocumentService.getCourse(id);
        return new PageMeta(c.name() + SUFFIX, clip(c.name() + " (" + c.sectionName() + ") — "
                + c.documentCount() + " documents partagés par les étudiants de l'ISFCE : synthèses, notes, "
                + "exercices. Freenote, le hub des documents de l'ISFCE."), null);
    }

    private PageMeta document(long id) {
        PublicDocumentStatus status = publicDocumentService.getStatus(id);
        if (!status.exists()) {
            return null;
        }
        if (!status.publiclyVisible()) {
            return new PageMeta(status.title() + SUFFIX,
                    "Document réservé aux étudiants de l'ISFCE. Connecte-toi avec ton adresse @isfce.be "
                            + "pour le consulter sur Freenote.", null);
        }
        PublicDocumentSummary d = publicDocumentService.getExcerpt(id);
        return new PageMeta(d.title() + SUFFIX, clip(d.courseName() + " (" + d.sectionName()
                + ") — document partagé par les étudiants de l'ISFCE sur Freenote."), null);
    }

    private PageMeta news(String id) {
        for (NewsItem n : newsService.getNews()) {
            if (id.equals(n.id())) {
                String text = n.content() == null ? "" : SPACES.matcher(TAGS.matcher(n.content()).replaceAll(" "))
                        .replaceAll(" ").trim();
                return new PageMeta(n.title() + SUFFIX,
                        text.isEmpty() ? "Actualité de l'ISFCE, relayée sur Freenote." : clip(text),
                        n.thumbnail());
            }
        }
        return null;
    }

    private static String clip(String text) {
        return text.length() <= DESCRIPTION_MAX ? text : text.substring(0, DESCRIPTION_MAX - 1).trim() + "…";
    }

    private static Map<String, PageMeta> loadStaticPages() {
        try (InputStream in = SeoPageResolver.class.getResourceAsStream("/seo/pages.json")) {
            if (in == null) {
                return Map.of();
            }
            return Map.copyOf(new ObjectMapper().readValue(in, new TypeReference<Map<String, PageMeta>>() {}));
        } catch (IOException | RuntimeException e) {
            log.warn("seo/pages.json illisible, aperçus par défaut pour les pages fixes : {}", e.getMessage());
            return Map.of();
        }
    }
}
