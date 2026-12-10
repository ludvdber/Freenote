package be.freenote.exception;

import be.freenote.dto.response.ErrorResponse;
import be.freenote.service.SystemAlertService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** Optionnel : absent des tranches {@code @WebMvcTest}, qui n'ont pas besoin des alertes. */
    private SystemAlertService systemAlertService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    void setSystemAlertService(SystemAlertService systemAlertService) {
        this.systemAlertService = systemAlertService;
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        return buildResponse(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResource(NoResourceFoundException ex) {
        return buildResponse(HttpStatus.NOT_FOUND, "Endpoint not found");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleBadRequest(IllegalArgumentException ex) {
        return buildResponse(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getAllErrors().stream()
                .map(error -> {
                    String field = ((FieldError) error).getField();
                    return field + ": " + error.getDefaultMessage();
                })
                .collect(Collectors.joining(", "));
        return buildResponse(HttpStatus.BAD_REQUEST, message);
    }

    @ExceptionHandler(jakarta.validation.ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(
            jakarta.validation.ConstraintViolationException ex) {
        String message = ex.getConstraintViolations().stream()
                .map(v -> v.getMessage())
                .collect(Collectors.joining(", "));
        return buildResponse(HttpStatus.BAD_REQUEST, message);
    }

    /**
     * Corps JSON illisible/malformé (syntaxe cassée, null sur un champ primitif, type inattendu).
     * Erreur du CLIENT → 400 propre, pas un 500 + stack trace (les bots qui postent du garbage
     * rempliraient sinon les logs d'erreurs). Le détail Jackson n'est pas renvoyé (noms de classes
     * internes).
     */
    @ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableBody(
            org.springframework.http.converter.HttpMessageNotReadableException ex) {
        return buildResponse(HttpStatus.BAD_REQUEST, "Corps de requête invalide");
    }

    @ExceptionHandler(UnauthorizedException.class)
    public ResponseEntity<ErrorResponse> handleUnauthorized(UnauthorizedException ex) {
        return buildResponse(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    @ExceptionHandler({ForbiddenException.class, AccessDeniedException.class})
    public ResponseEntity<ErrorResponse> handleForbidden(Exception ex) {
        return buildResponse(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ErrorResponse> handleConflict(DuplicateResourceException ex) {
        return buildResponse(HttpStatus.CONFLICT, ex.getMessage());
    }

    /**
     * A unique/foreign-key constraint was violated under a race the service couldn't pre-check
     * (e.g. two provisional accounts confirming the same unclaimed {@code @isfce.be} email within the
     * 15-min window — {@code users.email_hash} is UNIQUE). Without this handler it would fall through
     * to {@link #handleGeneric} as a 500 + full stack trace; surface a clean 409 instead. The DB
     * message is not echoed back (it can leak column/constraint names).
     */
    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrity(
            org.springframework.dao.DataIntegrityViolationException ex) {
        log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
        return buildResponse(HttpStatus.CONFLICT, "Conflit : cette donnée existe déjà ou n'est plus valide");
    }

    @ExceptionHandler(PayloadTooLargeException.class)
    public ResponseEntity<ErrorResponse> handlePayloadTooLarge(PayloadTooLargeException ex) {
        return buildResponse(HttpStatus.CONTENT_TOO_LARGE, ex.getMessage());
    }

    /**
     * Multipart payload over the configured limits (a single part &gt; {@code max-file-size} or the whole
     * request &gt; {@code max-request-size} — e.g. too many / too heavy uploaded photos). Spring throws this
     * during multipart parsing; without an explicit handler it would fall through to {@link #handleGeneric}
     * and surface as a 500 + full-stack ERROR log instead of a clean 413.
     */
    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleMaxUpload(
            org.springframework.web.multipart.MaxUploadSizeExceededException ex) {
        return buildResponse(HttpStatus.CONTENT_TOO_LARGE, "Fichier trop volumineux (limite d'envoi dépassée)");
    }

    @ExceptionHandler(RateLimitExceededException.class)
    public ResponseEntity<ErrorResponse> handleRateLimit(RateLimitExceededException ex) {
        ResponseEntity.BodyBuilder builder = ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS);
        if (ex.getRetryAfterSeconds() > 0) {
            builder.header(HttpHeaders.RETRY_AFTER, String.valueOf(ex.getRetryAfterSeconds()));
        }
        return builder.body(new ErrorResponse(
                HttpStatus.TOO_MANY_REQUESTS.value(), ex.getMessage(), LocalDateTime.now()));
    }

    /**
     * A bot hit a valid path with the wrong HTTP method (e.g. {@code GET /api/documents}, which is
     * POST-only). Return a clean 405 instead of letting {@link #handleGeneric} log a full-stack ERROR.
     */
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        return buildResponse(HttpStatus.METHOD_NOT_ALLOWED, "Method not allowed");
    }

    /**
     * Paramètre de type incompatible — vu en prod : {@code GET /api/documents/NaN} (une URL
     * {@code /documents/abc} devient {@code Number("abc")} côté SPA, ou un scanner). C'est une erreur
     * du CLIENT : elle tombait dans {@link #handleGeneric} → 500 + alerte système. Une variable de
     * chemin invalide désigne une ressource qui ne peut pas exister → 404 (le front affiche alors son
     * état « n'existe plus ») ; un paramètre de requête invalide → 400. Jamais d'alerte.
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        if (ex.getParameter().hasParameterAnnotation(PathVariable.class)) {
            return buildResponse(HttpStatus.NOT_FOUND, "Resource not found");
        }
        return buildResponse(HttpStatus.BAD_REQUEST, "Paramètre invalide : " + ex.getName());
    }

    /**
     * Le client exige un format que l'endpoint ne produit pas (en-tête {@code Accept} d'un bot, par
     * ex. {@code text/html} sur une route JSON). Vu en prod comme « 500 non gérée ». 406 SANS corps :
     * par définition aucun format acceptable ne permettrait d'écrire un {@link ErrorResponse}.
     */
    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<Void> handleNotAcceptable(HttpMediaTypeNotAcceptableException ex) {
        return ResponseEntity.status(HttpStatus.NOT_ACCEPTABLE).build();
    }

    @ExceptionHandler(FileStorageException.class)
    public ResponseEntity<ErrorResponse> handleFileStorage(FileStorageException ex) {
        return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage());
    }

    @ExceptionHandler(ServiceUnavailableException.class)
    public ResponseEntity<ErrorResponse> handleServiceUnavailable(ServiceUnavailableException ex) {
        return buildResponse(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage());
    }

    /**
     * SSE client disconnected mid-stream (tab closed, network drop, Cloudflare cut). Spring raises
     * this when the heartbeat / fan-out tries to write to a socket the browser already closed. The
     * response stream is gone, so there is nothing to send back — swallow it quietly (void = no body)
     * instead of letting {@link #handleGeneric} log a 500 and then fail to serialize an ErrorResponse
     * into the {@code text/event-stream} response (HttpMessageNotWritableException).
     */
    @ExceptionHandler(AsyncRequestNotUsableException.class)
    public void handleClientDisconnect(AsyncRequestNotUsableException ex) {
        log.debug("Async request no longer usable (client disconnected): {}", ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneric(Exception ex) throws Exception {
        // Let Spring Security exceptions propagate to the security filter chain
        if (ex instanceof org.springframework.security.core.AuthenticationException
                || ex instanceof AccessDeniedException) {
            throw ex;
        }
        log.error("Unhandled exception", ex);
        if (systemAlertService != null) {
            systemAlertService.raise("500:" + ex.getClass().getSimpleName(),
                    "Erreur 500 non gérée : " + ex.getClass().getSimpleName() + " — " + ex.getMessage());
        }
        return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred");
    }

    private ResponseEntity<ErrorResponse> buildResponse(HttpStatus status, String message) {
        ErrorResponse error = new ErrorResponse(status.value(), message, LocalDateTime.now());
        return ResponseEntity.status(status).body(error);
    }
}
