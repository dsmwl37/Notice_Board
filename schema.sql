-- schema.sql
-- board_db 데이터베이스를 사용하도록 설정
USE board_db;

-- 기존 테이블이 있다면 삭제하고 새로 생성
DROP TABLE IF EXISTS board;

-- board 테이블 생성
CREATE TABLE board (
    id INT AUTO_INCREMENT PRIMARY KEY,  -- 게시물 고유 번호 (자동 증가, 기본 키)
    title VARCHAR(255) NOT NULL,        -- 제목 (필수 입력)
    content TEXT NOT NULL,              -- 내용 (필수 입력)
    author VARCHAR(100) NOT NULL,       -- 작성자 (필수 입력)
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- 작성 일시 (현재 시간 자동 입력)
    views INT DEFAULT 0                 -- 조회수 (기본값 0)
);

-- 테스트 데이터 삽입 (선택 사항이지만 테스트에 유용함)
INSERT INTO board (title, content, author) VALUES
('첫 번째 게시글입니다.', 'Node.js 게시판을 위한 테스트 내용입니다.', '개발자'),
('페이지네이션 테스트', '목록 표시 기능 확인용 게시글입니다.', '테스터');