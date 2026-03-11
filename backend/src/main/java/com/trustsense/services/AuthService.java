package com.trustsense.services;

import com.trustsense.models.Session;
import com.trustsense.models.SessionState;
import com.trustsense.models.User;
import com.trustsense.models.dto.LoginRequest;
import com.trustsense.models.dto.LoginResponse;
import com.trustsense.repositories.SessionRepository;
import com.trustsense.repositories.UserRepository;
import com.trustsense.security.JwtUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final SessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository,
                       SessionRepository sessionRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Invalid username or password"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Invalid username or password");
        }
        Session session = new Session();
        session.setId(UUID.randomUUID().toString());
        session.setUserId(user.getId());
        session.setUsername(user.getUsername());
        session.setState(SessionState.ACTIVE);
        session.setTrustScore(100);
        session = sessionRepository.save(session);
        String token = jwtUtil.generateToken(session.getId(), user.getUsername());
        boolean faceRegistered = session.getFaceDescriptor() != null && !session.getFaceDescriptor().isEmpty();
        return new LoginResponse(session.getId(), token, user.getUsername(), faceRegistered, user.isContinuousVerificationEnabled());
    }

    public void register(String username, String password, boolean continuousVerificationEnabled) {
        if (userRepository.existsByUsername(username)) {
            throw new RuntimeException("Username already exists");
        }
        User user = new User(username, passwordEncoder.encode(password));
        user.setContinuousVerificationEnabled(continuousVerificationEnabled);
        userRepository.save(user);
    }
}
