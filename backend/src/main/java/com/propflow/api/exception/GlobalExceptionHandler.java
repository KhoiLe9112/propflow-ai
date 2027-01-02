package com.propflow.api.exception;

import com.propflow.api.dto.ApiDtos.ApiErrorDetail;
import com.propflow.api.dto.ApiDtos.ApiErrorEnvelope;
import com.propflow.api.dto.ApiDtos.ApiErrorPayload;
import com.propflow.api.security.RequestIdFilter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.Instant;
import java.util.List;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    public static ApiErrorEnvelope buildEnvelope(
            String code,
            String message,
            int status,
            List<ApiErrorDetail> details
    ) {
        String requestId = RequestIdFilter.currentRequestId();
        return new ApiErrorEnvelope(new ApiErrorPayload(
                code,
                message,
                status,
                details == null ? List.of() : details,
                requestId,
                Instant.now().toString()
        ));
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiErrorEnvelope> handleApiException(ApiException ex) {
        ApiErrorEnvelope body = buildEnvelope(
                ex.getCode(),
                ex.getMessage(),
                ex.getStatus().value(),
                ex.getDetails()
        );
        return ResponseEntity.status(ex.getStatus()).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorEnvelope> handleValidation(MethodArgumentNotValidException ex) {
        List<ApiErrorDetail> details = ex.getBindingResult().getFieldErrors().stream()
                .map(this::toDetail)
                .toList();
        ApiErrorEnvelope body = buildEnvelope(
                "VALIDATION_ERROR",
                "One or more fields failed validation.",
                HttpStatus.UNPROCESSABLE_ENTITY.value(),
                details
        );
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(body);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorEnvelope> handleUnreadable(HttpMessageNotReadableException ex) {
        ApiErrorEnvelope body = buildEnvelope(
                "BAD_REQUEST",
                "Malformed JSON request body.",
                HttpStatus.BAD_REQUEST.value(),
                List.of()
        );
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorEnvelope> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        String field = ex.getName();
        String issue = "Invalid value for parameter '" + field + "'.";
        ApiErrorEnvelope body = buildEnvelope(
                "BAD_REQUEST",
                issue,
                HttpStatus.BAD_REQUEST.value(),
                List.of(new ApiErrorDetail(field, issue))
        );
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorEnvelope> handleAuth(AuthenticationException ex) {
        ApiErrorEnvelope body = buildEnvelope(
                "UNAUTHORIZED",
                "Authentication is required to access this resource.",
                HttpStatus.UNAUTHORIZED.value(),
                List.of()
        );
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorEnvelope> handleAccessDenied(AccessDeniedException ex) {
        ApiErrorEnvelope body = buildEnvelope(
                "FORBIDDEN",
                "You do not have permission to access this resource.",
                HttpStatus.FORBIDDEN.value(),
                List.of()
        );
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiErrorEnvelope> handleNoResourceFound(NoResourceFoundException ex) {
        return notFoundResponse();
    }

    @ExceptionHandler(NoHandlerFoundException.class)
    public ResponseEntity<ApiErrorEnvelope> handleNoHandlerFound(NoHandlerFoundException ex) {
        return notFoundResponse();
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorEnvelope> handleMethodNotAllowed(HttpRequestMethodNotSupportedException ex) {
        ApiErrorEnvelope body = buildEnvelope(
                "METHOD_NOT_ALLOWED",
                "HTTP method is not supported for this endpoint.",
                HttpStatus.METHOD_NOT_ALLOWED.value(),
                List.of()
        );
        ResponseEntity.BodyBuilder builder = ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED);
        if (ex.getSupportedHttpMethods() != null && !ex.getSupportedHttpMethods().isEmpty()) {
            builder.allow(ex.getSupportedHttpMethods().toArray(HttpMethod[]::new));
        }
        return builder.body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorEnvelope> handleUnexpected(Exception ex) {
        log.error("Unhandled API exception", ex);
        ApiErrorEnvelope body = buildEnvelope(
                "INTERNAL_ERROR",
                "Something went wrong while processing your request. Please try again.",
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                List.of()
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

    private ResponseEntity<ApiErrorEnvelope> notFoundResponse() {
        ApiErrorEnvelope body = buildEnvelope(
                "NOT_FOUND",
                "The requested resource was not found.",
                HttpStatus.NOT_FOUND.value(),
                List.of()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }

    private ApiErrorDetail toDetail(FieldError fe) {
        String issue = fe.getDefaultMessage() == null ? "Invalid value." : fe.getDefaultMessage();
        return new ApiErrorDetail(fe.getField(), issue);
    }
}
