package com.paymentgateway.auth_service.auth;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.ui.Model;


@Controller
public class LoginController {

    private final String webBaseUrl;

    public LoginController(@Value("${app.web-base-url}") String webBaseUrl) {
        this.webBaseUrl = webBaseUrl;
    }

    @GetMapping("/login")
    public String login(Model model) {
        model.addAttribute("registerUrl", webBaseUrl + "/register");
        return "login";
    }
}