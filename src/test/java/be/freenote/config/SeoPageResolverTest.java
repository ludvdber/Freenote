package be.freenote.config;

import be.freenote.dto.response.GuideResponse;
import be.freenote.dto.response.NewsItem;
import be.freenote.dto.response.PublicCourseResponse;
import be.freenote.dto.response.PublicDocumentStatus;
import be.freenote.dto.response.PublicDocumentSummary;
import be.freenote.exception.ResourceNotFoundException;
import be.freenote.service.GuideService;
import be.freenote.service.NewsService;
import be.freenote.service.PublicDocumentService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class SeoPageResolverTest {

    private final GuideService guides = mock(GuideService.class);
    private final PublicDocumentService documents = mock(PublicDocumentService.class);
    private final NewsService news = mock(NewsService.class);
    private final SeoPageResolver resolver = new SeoPageResolver(guides, documents, news);

    @Test
    void staticPagesComeFromTheBundledTable() {
        assertThat(resolver.resolve("/outils/quiz").title())
                .isEqualTo("Quiz et QCM en ligne : crée, partage et joue gratuitement · Freenote");
        assertThat(resolver.resolve("/").title()).isEqualTo("Freenote : éclaire ta promo");
        verifyNoInteractions(guides, documents, news);
    }

    @Test
    void guideUsesTitleAndSummaryWithoutAskingForContent() {
        when(guides.getPublishedBySlug("decalage-binaire-java", false)).thenReturn(new GuideResponse(
                1L, "decalage-binaire-java", "Le décalage binaire en Java", "Comprendre << et >>.", null,
                "Java", null, "Ludo", true, true, LocalDateTime.now(), LocalDateTime.now()));

        SeoPageResolver.PageMeta meta = resolver.resolve("/guides/decalage-binaire-java");

        assertThat(meta.title()).isEqualTo("Le décalage binaire en Java · Freenote");
        assertThat(meta.description()).isEqualTo("Comprendre << et >>.");
    }

    @Test
    void courseDescribesItsDocuments() {
        when(documents.getCourse(42L)).thenReturn(new PublicCourseResponse(42L, "Statistiques", "Informatique", 7, 2));

        SeoPageResolver.PageMeta meta = resolver.resolve("/courses/42");

        assertThat(meta.title()).isEqualTo("Statistiques · Freenote");
        assertThat(meta.description()).startsWith("Statistiques (Informatique) — 7 documents");
    }

    @Test
    void reservedDocumentOnlyRevealsItsTitle() {
        when(documents.getStatus(9L)).thenReturn(PublicDocumentStatus.reserved("Examen janvier 2025"));

        SeoPageResolver.PageMeta meta = resolver.resolve("/documents/9");

        assertThat(meta.title()).isEqualTo("Examen janvier 2025 · Freenote");
        assertThat(meta.description()).startsWith("Document réservé aux étudiants de l'ISFCE");
    }

    @Test
    void publicDocumentShowsItsCourse() {
        when(documents.getStatus(5L)).thenReturn(PublicDocumentStatus.visible("Notes réseau"));
        when(documents.getExcerpt(5L)).thenReturn(new PublicDocumentSummary(5L, "Notes réseau", "Réseaux",
                "Informatique", "NOTES", "2025", BigDecimal.ZERO, 0, LocalDateTime.now()));

        assertThat(resolver.resolve("/documents/5").description()).startsWith("Réseaux (Informatique) — document partagé");
    }

    @Test
    void unknownOrHiddenDocumentKeepsDefault() {
        when(documents.getStatus(3L)).thenReturn(PublicDocumentStatus.unknown());

        assertThat(resolver.resolve("/documents/3")).isNull();
    }

    @Test
    void newsStripsHtmlAndKeepsThumbnail() {
        when(news.getNews()).thenReturn(List.of(new NewsItem("post-1", "Rentrée 2026", "2026-09-01", List.of(),
                "https://isfce.blogspot.com/x", "<p>Les <b>cours</b>\n reprennent.</p>", "https://img.example/a.jpg")));

        SeoPageResolver.PageMeta meta = resolver.resolve("/news/post-1");

        assertThat(meta.description()).isEqualTo("Les cours reprennent.");
        assertThat(meta.image()).isEqualTo("https://img.example/a.jpg");
    }

    @Test
    void lookupFailureFallsBackToDefault() {
        when(guides.getPublishedBySlug("brouillon", false)).thenThrow(new ResourceNotFoundException("Guide", "slug", "brouillon"));

        assertThat(resolver.resolve("/guides/brouillon")).isNull();
        assertThat(resolver.resolve("/profile")).isNull();
    }
}
