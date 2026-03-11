package com.trustsense.config;

import com.trustsense.models.User;
import com.trustsense.repositories.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    public CommandLineRunner init(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            if (userRepository.findByUsername("demo").isEmpty()) {
                User demo = new User("demo", passwordEncoder.encode("demo123"));
                userRepository.save(demo);
            }
        };
    }
}
