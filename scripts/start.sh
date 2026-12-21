#!/bin/bash
cd /home/ec2-user/app/backend
nohup java -jar app.jar > /home/ec2-user/app/backend/app.log 2>&1 &
