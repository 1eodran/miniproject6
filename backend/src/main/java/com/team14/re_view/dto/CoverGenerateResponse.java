package com.team14.re_view.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

// 6.6 AI 표지 생성 응답: PNG 이미지의 Base64 (프론트가 Data URL로 바꿔 PATCH로 저장)
public record CoverGenerateResponse(@JsonProperty("b64_json") String b64Json) {
}