// server.js (전체 코드)

const express = require('express');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

// 환경 변수 설정
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const ITEMS_PER_PAGE = 10; // 페이지당 표시할 게시물 수

// DB 연결 풀 설정
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// 미들웨어 설정
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true })); // 폼 데이터 파싱

// --- 1. 게시물 목록, 페이지네이션, 검색 (Read) ---
app.get('/', async (req, res) => {
    let connection;
    try {
        const page = parseInt(req.query.page) || 1;
        const search = req.query.search || '';
        const offset = (page - 1) * ITEMS_PER_PAGE;
        let queryParams = [];
        let whereClause = '';

        if (search) {
            whereClause = ' WHERE title LIKE ?';
            queryParams.push(`%${search}%`);
        }

        connection = await pool.getConnection();

        // 1. 총 게시물 수 계산
        const [countRows] = await connection.execute(`SELECT COUNT(*) as total FROM board${whereClause}`, queryParams);
        const totalCount = countRows[0].total;
        const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

       // server.js (수정된 코드 부분)

        // 2. 게시물 목록 가져오기 (이 쿼리 라인을 아래와 같이 수정해야 합니다.)
        const dataQuery = `SELECT id, title, author, views, DATE_FORMAT(created_at, '%Y-%m-%d') as created_at 
                           FROM board${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`;
        
        // 최종 쿼리 파라미터 조합은 그대로 유지
        const finalQueryParams = [...queryParams, ITEMS_PER_PAGE, offset];
        
        const [posts] = await connection.query(dataQuery, finalQueryParams);

        res.render('list', { 
            posts,
            currentPage: page, 
            totalPages, 
            search,
            totalCount
        });
    } catch (err) {
        console.error('Error fetching board list:', err);
        res.status(500).send('Database Error');
    } finally {
        if (connection) connection.release();
    }
});

// --- 2. 게시물 상세 보기 및 조회수 증가 (Read) ---
app.get('/post/:id', async (req, res) => {
    const postId = req.params.id;
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction(); 

        // 1. 조회수 증가
        await connection.execute('UPDATE board SET views = views + 1 WHERE id = ?', [postId]);

        // 2. 게시물 정보 가져오기
        const [rows] = await connection.execute('SELECT * FROM board WHERE id = ?', [postId]);
        
        await connection.commit(); 

        if (rows.length === 0) return res.status(404).send('Post not found');

        res.render('view', { post: rows[0] }); 
    } catch (err) {
        if (connection) await connection.rollback(); 
        console.error('Error fetching post detail:', err);
        res.status(500).send('Database Error');
    } finally {
        if (connection) connection.release();
    }
});


// --- 3. 게시물 작성 (Create) - 폼 표시 ---
app.get('/write', (req, res) => {
    res.render('write', { post: null, action: 'write' });
});

// --- 4. 게시물 작성 (Create) - 데이터 처리 ---
app.post('/write', async (req, res) => {
    const { title, author, content } = req.body;
    try {
        const query = 'INSERT INTO board (title, author, content) VALUES (?, ?, ?)';
        await pool.execute(query, [title, author, content]);
        res.redirect('/');
    } catch (err) {
        console.error('Error adding post:', err);
        res.status(500).send('Database Error');
    }
});

// --- 5. 게시물 수정 (Update) - 폼 표시 ---
app.get('/edit/:id', async (req, res) => {
    const postId = req.params.id;
    try {
        const [rows] = await pool.execute('SELECT * FROM board WHERE id = ?', [postId]);
        if (rows.length === 0) return res.status(404).send('Post not found');
        res.render('write', { post: rows[0], action: 'edit' }); 
    } catch (err) {
        console.error('Error fetching post for edit:', err);
        res.status(500).send('Database Error');
    }
});

// --- 6. 게시물 수정 (Update) - 데이터 처리 ---
app.post('/edit/:id', async (req, res) => {
    const postId = req.params.id;
    const { title, author, content } = req.body;
    try {
        const query = 'UPDATE board SET title = ?, author = ?, content = ? WHERE id = ?';
        await pool.execute(query, [title, author, content, postId]);
        res.redirect(`/post/${postId}`);
    } catch (err) {
        console.error('Error updating post:', err);
        res.status(500).send('Database Error');
    }
});

// --- 7. 게시물 삭제 (Delete) ---
app.post('/delete/:id', async (req, res) => {
    const postId = req.params.id;
    try {
        await pool.execute('DELETE FROM board WHERE id = ?', [postId]);
        res.redirect('/');
    } catch (err) {
        console.error('Error deleting post:', err);
        res.status(500).send('Database Error');
    }
});


// 서버 시작
app.listen(port, () => {
    console.log(`게시판 서버 실행됨: http://localhost:${port}`);
});