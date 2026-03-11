package com.trustsense;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TrustSenseApplication {

    public static void main(String[] args) {
        SpringApplication.run(TrustSenseApplication.class, args);
    }
}
