package com.propflow.api.security;

import com.propflow.api.entity.UserRole;

public record AuthPrincipal(String userId, String email, UserRole role) {}
