package com.team14.re_view;

import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@Disabled("CI(CodeBuild)는 RDS에 접근할 수 없음. 앱 기동과 DB 연결은 배포 단계 ValidateService(actuator health)에서 검증")
@SpringBootTest
class ReViewApplicationTests {
	
	@Test
	void contextLoads() {
	}

}
