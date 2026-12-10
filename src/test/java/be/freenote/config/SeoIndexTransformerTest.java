package be.freenote.config;

import jakarta.servlet.RequestDispatcher;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.servlet.resource.ResourceTransformerChain;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SeoIndexTransformerTest {

    private static final String SHELL = """
            <link rel="canonical" href="https://freenote.be/" data-seo-static />
            <link rel="icon" href="/favicon.svg" />
            <meta property="og:url" content="https://freenote.be/" data-seo-static />
            <meta name="description" content="Accueil" data-seo-static />
            <meta property="og:title" content="Freenote" data-seo-static />
            <meta property="og:image" content="https://freenote.be/og-image.png" data-seo-static />
            <title>Freenote : éclaire ta promo</title>
            """;

    private final SeoIndexTransformer transformer = new SeoIndexTransformer("https://freenote.be/", () -> null);

    private static Resource named(String filename, String body) {
        return new ByteArrayResource(body.getBytes(StandardCharsets.UTF_8)) {
            @Override
            public String getFilename() {
                return filename;
            }

            @Override
            public long lastModified() {
                return 0L;
            }
        };
    }

    private String serve(MockHttpServletRequest request, Resource resource) throws Exception {
        ResourceTransformerChain chain = mock(ResourceTransformerChain.class);
        when(chain.transform(any(), any())).thenReturn(resource);
        return new String(transformer.transform(request, resource, chain).getContentAsByteArray(),
                StandardCharsets.UTF_8);
    }

    @Test
    void deepLinkGetsItsOwnCanonicalAndOgUrl() throws Exception {
        String html = serve(new MockHttpServletRequest("GET", "/guides/decalage-binaire-java/"),
                named("index.html", SHELL));

        assertThat(html)
                .contains("<link rel=\"canonical\" href=\"https://freenote.be/guides/decalage-binaire-java\" data-seo-static />")
                .contains("<meta property=\"og:url\" content=\"https://freenote.be/guides/decalage-binaire-java\" data-seo-static />")
                .contains("<link rel=\"icon\" href=\"/favicon.svg\" />");
    }

    @Test
    void homeForwardedToIndexHtmlKeepsRootCanonical() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/index.html");
        request.setAttribute(RequestDispatcher.FORWARD_REQUEST_URI, "/");

        assertThat(serve(request, named("index.html", SHELL)))
                .contains("href=\"https://freenote.be/\" data-seo-static");
    }

    @Test
    void suspiciousPathFallsBackToRoot() throws Exception {
        String html = serve(new MockHttpServletRequest("GET", "/x\"><script>alert(1)</script>"),
                named("index.html", SHELL));

        assertThat(html).doesNotContain("<script>").contains("href=\"https://freenote.be/\" data-seo-static");
    }

    @Test
    void knownPageGetsEscapedTitleDescriptionAndImage() throws Exception {
        SeoPageResolver resolver = mock(SeoPageResolver.class);
        when(resolver.resolve("/news/post-1")).thenReturn(new SeoPageResolver.PageMeta(
                "Rentrée \"2026\" <b>$1</b> · Freenote", "Infos & dates", "https://blogger.googleusercontent.com/a.jpg"));
        ResourceTransformerChain chain = mock(ResourceTransformerChain.class);
        Resource shell = named("index.html", SHELL);
        when(chain.transform(any(), any())).thenReturn(shell);

        String html = new String(new SeoIndexTransformer("https://freenote.be", () -> resolver)
                .transform(new MockHttpServletRequest("GET", "/news/post-1"), shell, chain)
                .getContentAsByteArray(), StandardCharsets.UTF_8);

        assertThat(html)
                .contains("<title>Rentrée &quot;2026&quot; &lt;b&gt;$1&lt;/b&gt; · Freenote</title>")
                .contains("<meta name=\"description\" content=\"Infos &amp; dates\" data-seo-static />")
                .contains("<meta property=\"og:title\" content=\"Rentrée &quot;2026&quot; &lt;b&gt;$1&lt;/b&gt; · Freenote\" data-seo-static />")
                .contains("<meta property=\"og:image\" content=\"https://blogger.googleusercontent.com/a.jpg\" data-seo-static />")
                .doesNotContain("<b>");
    }

    @Test
    void unknownPageKeepsDefaultPreview() throws Exception {
        assertThat(serve(new MockHttpServletRequest("GET", "/profile"), named("index.html", SHELL)))
                .contains("<title>Freenote : éclaire ta promo</title>")
                .contains("content=\"Accueil\" data-seo-static");
    }

    @Test
    void otherResourcesAreUntouched() throws Exception {
        Resource css = named("site.css", "body{}");
        ResourceTransformerChain chain = mock(ResourceTransformerChain.class);
        when(chain.transform(any(), any())).thenReturn(css);

        assertThat(transformer.transform(new MockHttpServletRequest("GET", "/site.css"), css, chain)).isSameAs(css);
    }
}
