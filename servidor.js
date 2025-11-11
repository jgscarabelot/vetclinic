import express from "express";
import session from "express-session";
import cors from "cors";
import pool from "./conexao.js";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.use(
  session({
    secret: "chave-secreta",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false },
  })
);

app.use(express.static(path.join(__dirname, "publico")));

function verificarLogin(req, res, next) {
  if (req.session.logado) {
    next();
  } else {
    res.redirect("/index.html?erro=2");
  }
}


app.get("/", (req, res) => {
  res.redirect("/index.html");
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/index.html");
  });
});

app.post("/login", (req, res) => {
  const { login, senha } = req.body;
  pool.query(
    "SELECT * FROM usuario WHERE login=$1 AND senha=$2",
    [login, senha],
    (error, results) => {
      if (error) {
        return res
          .status(500)
          .json({ error: "Erro ao consultar o banco de dados" });
      }
      if (results.rows.length > 0) {
        req.session.logado = true;
        res.redirect("/area");
      } else {
        res.redirect("/index.html?erro=1");
      }
    }
  );
});

app.get("/area", verificarLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "privado", "area.html"));
});

app.get("/consultas", verificarLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "privado", "consultas.html"));
});

app.get("/historico", verificarLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "privado", "historico.html"));
});

app.get("/cadastro", verificarLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "privado", "cadastro.html"));
});

app.get("/excluir-consulta", verificarLogin, (req, res) => {
  const idConsulta = req.query.id;
  
  pool.query(
    "DELETE FROM consulta WHERE id_consulta = $1",
    [idConsulta],
    (error, results) => {
      if (error) {
        console.error(error);
        return res.status(500).send("Erro ao excluir consulta.");
      }
      res.redirect("/consultas");
    }
  );
});

app.get("/editar-consulta", verificarLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "privado", "editar-consulta.html"));
});

app.get("/api/consulta/:id", verificarLogin, (req, res) => {
  const idConsulta = req.params.id;

  pool.query(
    "SELECT *, TO_CHAR(data_hora, 'YYYY-MM-DD\"T\"HH24:MI') as data_hora_formatada FROM consulta WHERE id_consulta = $1",
    [idConsulta],
    (error, results) => {
      if (error || results.rows.length === 0) {
        return res.status(404).json({ error: "Consulta não encontrada" });
      }
      res.json({
          consulta: results.rows[0],
          data_hora_formatada: results.rows[0].data_hora_formatada
      });
    }
  );
});

app.post("/salvar-edicao", verificarLogin, (req, res) => {
  const { id_consulta, id_animal, id_usuario_vet, data_hora, descricao } = req.body;

  pool.query(
    `UPDATE consulta 
     SET id_animal = $1, id_usuario_vet = $2, data_hora = $3, descricao = $4
     WHERE id_consulta = $5`,
    [id_animal, id_usuario_vet, data_hora, descricao, id_consulta],
    (error, results) => {
      if (error) {
        console.error(error);
        return res.status(500).send("Erro ao salvar alterações.");
      }
      res.redirect("/consultas");
    }
  );
});

app.listen(3000, () => {
  console.log("Servidor rodando em http://localhost:3000");
});