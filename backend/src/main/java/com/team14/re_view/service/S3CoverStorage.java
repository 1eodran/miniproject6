package com.team14.re_view.service;

import com.team14.re_view.exception.BusinessException;
import com.team14.re_view.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.util.UUID;

// 표지(6.6)와 독서 기록 이미지(7.8) 공용 S3 저장소.
// 권한은 EC2 IAM 역할로 받으므로 액세스 키를 코드나 환경변수에 넣지 않는다.
// 객체 경로: images/{dir}/{UUID}.png  (표지 dir={userBookId}, 기록 dir=calendars/{calendarId})
@Slf4j
@Service
public class S3CoverStorage {
    private static final String ROOT = "images/";

    private final S3Client s3;
    private final String bucket;
    private final String publicBase; // https://{bucket}.s3.{region}.amazonaws.com/images/
    private final boolean configured;

    public S3CoverStorage(@Value("${S3_BUCKET:}") String bucket,
                          @Value("${S3_REGION:ap-northeast-2}") String region) {
        this.bucket = bucket.trim();
        this.configured = !this.bucket.isBlank();
        this.s3 = S3Client.builder().region(Region.of(region)).build();
        this.publicBase = "https://" + this.bucket + ".s3." + region + ".amazonaws.com/" + ROOT;
    }

    // 6.6·7.8 이미지 저장: 폴더에 새 파일 이름을 발급하고 업로드한 PNG의 공개 주소를 반환한다.
    public String upload(String dir, String dataUrl, String oldUrl) {
        byte[] png = CoverPng.decode(dataUrl); // 기존 검증(PNG 형식, 6 MiB 제한) 그대로 사용
        if (!configured) {
            throw new BusinessException(ErrorCode.COVER_STORAGE_NOT_CONFIGURED);
        }

        String filename = UUID.randomUUID() + ".png";
        String key = ROOT + dir + "/" + filename;
        String url = publicBase + dir + "/" + filename;

        // DB 커밋 후 이전 파일을, 롤백되면 이번에 올린 파일을 정리한다.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    remove(key);
                } else if (status == STATUS_COMMITTED) {
                    removeOwned(dir, oldUrl);
                }
            }
        });

        try {
            s3.putObject(PutObjectRequest.builder()
                            .bucket(bucket)
                            .key(key)
                            .contentType("image/png")
                            .cacheControl("public, max-age=31536000")
                            .build(),
                    RequestBody.fromBytes(png));
        } catch (SdkException e) {
            log.warn("S3 업로드 실패 (bucket={}, key={}): {}", bucket, key, e.getMessage());
            throw new BusinessException(ErrorCode.COVER_UPLOAD_FAILED);
        }
        return url;
    }

    // 6.5·7.7 삭제: DB 삭제가 커밋된 뒤 그 폴더의 이미지 파일을 정리한다.
    public void deleteAfterCommit(String dir, String url) {
        if (url == null) return;
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                removeOwned(dir, url);
            }
        });
    }

    // 우리가 이 버킷의 그 폴더에 올린 {UUID}.png만 지움 (다른 경로의 파일은 건드리지 않음)
    private void removeOwned(String dir, String url) {
        String prefix = publicBase + dir + "/";
        if (configured && url != null && url.startsWith(prefix)
                && url.substring(prefix.length()).matches("[a-f0-9-]{36}\\.png")) {
            remove(ROOT + url.substring(publicBase.length()));
        }
    }

    private void remove(String key) {
        try {
            s3.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (SdkException e) {
            log.warn("S3 파일 정리 실패 (bucket={}, key={})", bucket, key);
        }
    }
}