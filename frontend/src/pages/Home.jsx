
import React from "react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div>
      {/* Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
        <div className="container">
          <a className="navbar-brand fw-bold" href="#">Capela Studio</a>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav ms-auto">
              <li className="nav-item"><Link className="nav-link" to="/">Home</Link></li>
              <li className="nav-item"><a className="nav-link" href="#">Sobre</a></li>
              <li className="nav-item"><a className="nav-link" href="#">Cursos</a></li>
              <li className="nav-item"><a className="nav-link" href="#">Contato</a></li>
              <li className="nav-item"><Link className="nav-link" to="/login">Login</Link></li>
            </ul>
          </div>
        </div>
      </nav>

      {/* Hero / Banner */}
      <section className="bg-light text-dark text-center p-5" style={{ backgroundImage: 'url("https://picsum.photos/1200/400")', backgroundSize: "cover", backgroundPosition: "center", color: "white" }}>
        <div className="container py-5" style={{ backgroundColor: "rgba(0,0,0,0.5)", borderRadius: "10px" }}>
          <h1 className="display-4 fw-bold">Bem-vindo ao Capela Studio</h1>
          <p className="lead">Onde criatividade e aprendizado se encontram</p>
          <a href="#" className="btn btn-primary btn-lg mt-3">Começar agora</a>
        </div>
      </section>

      {/* Sobre */}
      <section className="py-5 text-center">
        <div className="container">
          <h2 className="fw-bold mb-4">Sobre Nós</h2>
          <p className="lead">Somos uma equipe apaixonada por design, música e tecnologia, dedicada a transformar ideias em experiências incríveis.</p>
          <img src="https://picsum.photos/600/300" alt="Sobre nós" className="img-fluid rounded mt-4" />
        </div>
      </section>

      {/* Cursos */}
      <section className="bg-light py-5">
        <div className="container text-center">
          <h2 className="fw-bold mb-4">Nossos Cursos</h2>
          <div className="row">
            <div className="col-md-4 mb-4">
              <div className="card h-100 shadow-sm">
                <img src="https://picsum.photos/300/200" className="card-img-top" alt="Curso 1" />
                <div className="card-body">
                  <h5 className="card-title">Produção Musical</h5>
                  <p className="card-text">Aprenda a criar e produzir suas próprias músicas com especialistas.</p>
                  <a href="#" className="btn btn-primary">Ver mais</a>
                </div>
              </div>
            </div>
            <div className="col-md-4 mb-4">
              <div className="card h-100 shadow-sm">
                <img src="https://picsum.photos/301/200" className="card-img-top" alt="Curso 2" />
                <div className="card-body">
                  <h5 className="card-title">Design Gráfico</h5>
                  <p className="card-text">Domine as ferramentas e técnicas do design moderno.</p>
                  <a href="#" className="btn btn-primary">Ver mais</a>
                </div>
              </div>
            </div>
            <div className="col-md-4 mb-4">
              <div className="card h-100 shadow-sm">
                <img src="https://picsum.photos/302/200" className="card-img-top" alt="Curso 3" />
                <div className="card-body">
                  <h5 className="card-title">Fotografia</h5>
                  <p className="card-text">Capture momentos incríveis e aprenda técnicas profissionais.</p>
                  <a href="#" className="btn btn-primary">Ver mais</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="bg-dark text-white text-center py-4">
        <p className="mb-0">© {new Date().getFullYear()} Capela Studio — Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}
