package com.social.app.controller;

import com.social.app.dto.request.PasswordChangeRequest;
import com.social.app.dto.request.ProfileUpdateRequest;
import com.social.app.dto.response.ApiResponse;
import com.social.app.dto.response.UserProfileDto;
import com.social.app.dto.response.UserSummaryDto;
import com.social.app.entity.User;
import com.social.app.service.AuthService;
import com.social.app.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final AuthService authService;

    public UserController(UserService userService, AuthService authService) {
        this.userService = userService;
        this.authService = authService;
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<UserSummaryDto>>> searchUsers(@RequestParam(name = "query", defaultValue = "") String query) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        List<UserSummaryDto> results = userService.searchUsers(query, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Search results fetched", results));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserProfileDto>> getUserProfile(@PathVariable("id") Long id) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        UserProfileDto profile = userService.getUserProfile(id, currentUser);
        return ResponseEntity.ok(ApiResponse.success("User profile fetched", profile));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<UserProfileDto>> updateProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        UserProfileDto updated = userService.updateProfile(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", updated));
    }

    @PutMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(@Valid @RequestBody PasswordChangeRequest request) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        userService.changePassword(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully"));
    }
}
