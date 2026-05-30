const express = require('express');
const path = require('path');
const db = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── Ranking ──────────────────────────────────────────────
// GET top 20
app.get('/api/ranking', (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT id, nome, pontuacao, acertos, total_perguntas, data FROM ranking ORDER BY pontuacao DESC, acertos DESC LIMIT 20'
    ).all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST salvar resultado
app.post('/api/ranking', (req, res) => {
  const { nome, pontuacao, acertos, total_perguntas } = req.body;
  if (!nome || pontuacao === undefined) {
    return res.status(400).json({ error: 'Nome e pontuação são obrigatórios' });
  }
  try {
    const stmt = db.prepare(
      'INSERT INTO ranking (nome, pontuacao, acertos, total_perguntas) VALUES (?, ?, ?, ?)'
    );
    const info = stmt.run(nome.trim().substring(0, 30), pontuacao, acertos || 0, total_perguntas || 20);
    const row = db.prepare('SELECT * FROM ranking WHERE id = ?').get(info.lastInsertRowid);

    // calcular posição
    const pos = db.prepare(
      'SELECT COUNT(*) as c FROM ranking WHERE pontuacao > ? OR (pontuacao = ? AND acertos > ?)'
    ).get(pontuacao, pontuacao, acertos || 0);

    res.json({ ...row, posicao: (pos.c + 1) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Rota raiz → index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n⚽  Neto Copa Game rodando em http://localhost:${PORT}\n`);
});
