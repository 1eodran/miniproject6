package com.team14.re_view.service;

// 6.6·7.8 이미지 저장소 공통 기능 (Supabase Storage / S3)
public interface CoverStorage {
    // Data URL(PNG)을 {dir}/{UUID}.png로 올리고 공개 주소를 돌려준다. 이전 파일은 커밋 후 정리.
    String upload(String dir, String dataUrl, String oldUrl);

    // DB 삭제가 커밋된 뒤 그 폴더의 이미지 파일을 정리한다.
    void deleteAfterCommit(String dir, String url);
}