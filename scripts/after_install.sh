#!/bin/bash
set -e

# 1) Parameter Store의 .env를 가져와서 백엔드 실행 폴더에 저장
aws ssm get-parameter --region ap-northeast-2 --name /team14/env \
  --with-decryption --query "Parameter.Value" --output text \
| tr -d '\r' > /home/ec2-user/app/backend/.env
chown ec2-user:ec2-user /home/ec2-user/app/backend/.env
chmod 600 /home/ec2-user/app/backend/.env

if [ ! -s /home/ec2-user/app/backend/.env ]; then
  echo "Parameter Store에서 .env를 가져오지 못했습니다 (이름/권한 확인)" >&2
  exit 1
fi

# 2) nginx가 /home/ec2-user 아래의 프론트 파일을 읽을 수 있게 (403 방지)
chmod 711 /home/ec2-user

cat > /etc/nginx/conf.d/app.conf << 'EOF'
server {
    listen 80;

    location / {
        root /home/ec2-user/app/frontend;
        try_files $uri /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        client_max_body_size 20m;   # 표지 저장 시 이미지(Base64, 수 MB) 업로드
        proxy_read_timeout 180s;    # AI 표지 생성 대기 (기본 60초면 끊김)
    }

    location /actuator/health {
        proxy_pass http://localhost:8080;
        access_log off;   # ALB가 몇 초마다 호출해서 로그가 쌓이지 않게
    }
}
EOF

nginx -t && systemctl restart nginx
