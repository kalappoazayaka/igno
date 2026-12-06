/**
 * Sign-up agreements shown on the clock-in pass.
 *
 * Bump AGREEMENT_VERSION whenever any text below changes in substance; the version
 * is stored in the user's metadata together with what they agreed to.
 *
 * These texts are a working draft for a student pilot. Have them reviewed before
 * a public launch (especially the retention period and overseas processing).
 */

export const AGREEMENT_VERSION = '2026-12-06'

export const SERVICE_CONTACT = 'krdr.robot@gmail.com'

export interface AgreementSection {
  heading: string
  body: string[]
}

export interface AgreementDoc {
  id: 'terms' | 'privacy' | 'age14' | 'security' | 'marketing'
  required: boolean
  label: string
  /** One line shown under the label */
  summary?: string
  sections?: AgreementSection[]
  /** Short bullet list (used for the security notice) */
  points?: string[]
}

export const TERMS_DOC: AgreementDoc = {
  id: 'terms',
  required: true,
  label: '서비스 이용약관 동의',
  sections: [
    {
      heading: '제1조 목적',
      body: [
        '이 약관은 Team IGNITE(이하 "운영팀")가 운영하는 IGNO 모의근무 워크스테이션(이하 "서비스")을 이용하는 조건과 절차를 정합니다.',
      ],
    },
    {
      heading: '제2조 서비스 내용',
      body: [
        '서비스는 가상 회사의 업무 과제, 입사시험, AI 팀장 피드백, 과정 기록과 IGNIUM 인증서를 제공합니다.',
        '과제 속 회사, 인물, 수치는 교육용으로 만든 가상의 정보이며 실제 기업과 관계가 없습니다.',
        'IGNIUM 인증서는 서비스 안에서 수행한 과정을 요약한 기록입니다. 국가 자격이나 특정 기업의 채용 보증이 아닙니다.',
      ],
    },
    {
      heading: '제3조 계정',
      body: [
        '회원은 본인의 이메일로 가입하며, 계정을 다른 사람에게 빌려주거나 넘길 수 없습니다.',
        '비밀번호 관리 책임은 회원에게 있습니다. 계정이 도용된 것 같으면 바로 비밀번호를 바꾸고 운영팀에 알려 주세요.',
      ],
    },
    {
      heading: '제4조 AI 피드백',
      body: [
        'AI 팀장 피드백은 생성형 AI가 만든 참고 의견입니다. 틀린 내용이 있을 수 있으니 중요한 판단에는 그대로 쓰지 마세요.',
        '피드백을 받으려면 답안 내용이 AI 제공사(Google Gemini 또는 Anthropic Claude)로 전송됩니다.',
      ],
    },
    {
      heading: '제5조 금지 행위',
      body: [
        '다른 사람의 개인정보나 회사 기밀, 저작권을 침해하는 자료를 답안이나 첨부 이미지로 올리지 마세요.',
        '서비스를 자동화 도구로 과도하게 호출하거나, 보안 기능을 우회하거나, 다른 회원의 계정에 접근하려는 행위를 금지합니다.',
        '위 행위가 확인되면 운영팀은 사전 안내 후 이용을 제한할 수 있습니다.',
      ],
    },
    {
      heading: '제6조 서비스 변경과 중단',
      body: [
        '서비스는 학생 팀이 운영하는 시범 서비스입니다. 기능이 바뀌거나 점검 등으로 잠시 멈출 수 있으며, 중요한 변경은 서비스 화면에서 미리 알립니다.',
      ],
    },
    {
      heading: '제7조 탈퇴',
      body: [
        `회원은 언제든 ${SERVICE_CONTACT}로 탈퇴를 요청할 수 있습니다. 운영팀은 본인 확인 후 지체 없이 계정과 관련 정보를 삭제합니다.`,
      ],
    },
    {
      heading: '제8조 약관 변경',
      body: [
        '약관을 바꿀 때는 시행 7일 전까지 서비스 화면에 알립니다. 회원에게 불리한 변경은 30일 전까지 알리고 다시 동의를 받습니다.',
      ],
    },
  ],
}

export const PRIVACY_DOC: AgreementDoc = {
  id: 'privacy',
  required: true,
  label: '개인정보 수집·이용 동의',
  sections: [
    {
      heading: '수집 항목',
      body: [
        '필수: 이메일 주소, 이름, 비밀번호(암호화된 값만 저장), 약관 동의 기록(항목, 버전, 시각)',
        '서비스 이용 중 자동 생성: 로그인 기록, 접속 IP, 브라우저 정보(인증 서버 보안 로그)',
      ],
    },
    {
      heading: '이용 목적',
      body: ['회원 확인과 로그인, 비밀번호 재설정, 모의근무 기록과 인증서에 이름 표시, 문의 응대, 부정 이용 방지'],
    },
    {
      heading: '보유 기간',
      body: [
        '탈퇴할 때까지 보관하고, 탈퇴하면 지체 없이 삭제합니다. 법령에 따라 보관해야 하는 정보는 해당 기간 동안만 따로 보관합니다.',
      ],
    },
    {
      heading: '처리 위탁',
      body: [
        'Supabase, Inc.: 회원 인증과 계정 정보 저장',
        'Google LLC(Gemini) 또는 Anthropic PBC(Claude): AI 팀장 피드백 생성(답안 내용만 전송, 이메일·비밀번호는 보내지 않음)',
        '위 업체의 서버는 국외에 있을 수 있습니다.',
      ],
    },
    {
      heading: '동의를 거부할 권리',
      body: [
        '동의하지 않을 수 있습니다. 다만 동의하지 않으면 회원가입을 할 수 없고, "가입 없이 시작"으로 이 기기에서만 체험할 수 있습니다.',
      ],
    },
  ],
}

export const AGE_DOC: AgreementDoc = {
  id: 'age14',
  required: true,
  label: '만 14세 이상입니다',
  summary: '만 14세 미만은 보호자 동의가 필요해 지금은 가입을 받지 않아요.',
}

export const SECURITY_DOC: AgreementDoc = {
  id: 'security',
  required: true,
  label: '보안 주의 사항을 읽었습니다',
  points: [
    '다른 사이트에서 쓰는 비밀번호를 그대로 쓰지 마세요. 한 곳에서 새면 다른 계정까지 위험해집니다.',
    'IGNO 운영팀은 메일, 전화, 메신저로 비밀번호나 인증 링크를 묻지 않습니다.',
    '학교 실습실처럼 여럿이 쓰는 컴퓨터에서는 "로그인 상태 유지"를 끄고, 다 쓰면 로그아웃하세요.',
    '진행 기록은 지금 이 브라우저에 저장됩니다. 공용 컴퓨터라면 다 쓴 뒤 "처음부터"로 기록을 지우세요.',
    'AI 키를 직접 넣었다면 그 키도 이 브라우저에만 저장됩니다. 공용 컴퓨터에서는 키를 넣지 마세요.',
    '답안과 첨부 이미지에 실제 고객 정보, 주민등록번호, 회사 기밀을 넣지 마세요.',
  ],
}

export const MARKETING_DOC: AgreementDoc = {
  id: 'marketing',
  required: false,
  label: '새 직무 트랙 소식 받기',
  summary: '새 트랙이 열리면 메일로 알려 드려요. 언제든 끌 수 있어요.',
}

export const AGREEMENT_DOCS: AgreementDoc[] = [TERMS_DOC, PRIVACY_DOC, AGE_DOC, SECURITY_DOC, MARKETING_DOC]
