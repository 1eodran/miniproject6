#!/bin/bash
for i in $(seq 1 30); do
  if curl -sf http://localhost:8080/actuator/health > /dev/null; then
    echo "Spring 정상 기동"
    exit 0
  fi
  sleep 5
done
echo "Spring 기동 실패" >&2
tail -n 50 /home/ec2-user/app/backend/app.log >&2
exit 1