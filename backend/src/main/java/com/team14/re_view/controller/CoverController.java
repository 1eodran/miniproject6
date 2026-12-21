package com.team14.re_view.controller;

import com.team14.re_view.dto.CoverGenerateRequest;
import com.team14.re_view.dto.CoverGenerateResponse;
import com.team14.re_view.service.OpenAiCoverClient;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// 6.6 AI 표지 생성 (로그인 필요: SecurityConfig에서 /api/v1/auth/** 외에는 토큰 검사)
// 생성만 하고 저장은 기존 PATCH /api/v1/user-books/{id} (coverImageUrl)로 한다.
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/covers")
public class CoverController {
    private final OpenAiCoverClient openAiCoverClient;

    @PostMapping("/generate")
    public CoverGenerateResponse generate(@Valid @RequestBody CoverGenerateRequest request) {
        String b64 = openAiCoverClient.generate(
                request.title().trim(),
                request.authorOrEmpty(),
                request.content().trim(),
                request.qualityOrDefault());
        return new CoverGenerateResponse(b64);
    }
}