package com.team14.re_view.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Locale;

// 6.6 AI 표지 생성 요청: 화면에서 고른 책 정보와 이미지 품질
public record CoverGenerateRequest(
        @NotBlank(message = "도서 제목을 확인해 주세요.")
        @Size(max = 300, message = "도서 제목은 300자까지 보낼 수 있습니다.")
        String title,

        @Size(max = 200, message = "저자 이름은 200자까지 보낼 수 있습니다.")
        String author,

        @NotBlank(message = "도서 내용을 확인해 주세요.")
        @Size(max = 3000, message = "도서 내용은 3000자까지 보낼 수 있습니다.")
        String content,

        @Pattern(regexp = "(?i)low|medium|high", message = "이미지 품질은 LOW, MEDIUM, HIGH 중에서 선택해 주세요.")
        String quality
) {
    // 품질을 안 보내면 medium
    public String qualityOrDefault() {
        return quality == null ? "medium" : quality.toLowerCase(Locale.ROOT);
    }

    public String authorOrEmpty() {
        return author == null ? "" : author.trim();
    }
}