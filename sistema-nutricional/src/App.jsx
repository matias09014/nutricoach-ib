import { useEffect, useState } from "react";
import { supabase } from "./services/supabase";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";
import { Bar, Line, Doughnut } from "react-chartjs-2";
import "./App.css";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend);

const ADMIN_USER = "admin";
const ADMIN_PASS = "admin123";

function App() {
  const [autenticado, setAutenticado] = useState(localStorage.getItem("nutricoach_sesion") === "activa");
  const [login, setLogin] = useState({ usuario: "", password: "" });
  const [vista, setVista] = useState("Panel principal");

  const [clientes, setClientes] = useState([]);
  const [alimentos, setAlimentos] = useState([]);
  const [comidas, setComidas] = useState([]);
  const [progreso, setProgreso] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);

  const [busqueda, setBusqueda] = useState("");
  const [busquedaAlimento, setBusquedaAlimento] = useState("");
  const [clienteActivo, setClienteActivo] = useState("");
  const [clienteEstadisticas, setClienteEstadisticas] = useState("");
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [fechaHistorial, setFechaHistorial] = useState("");

  const hoy = new Date().toISOString().slice(0, 10);

  function fechaEsFutura(fechaSeleccionada) {
    return fechaSeleccionada > hoy;
  }

  const [clienteForm, setClienteForm] = useState({
    nombre: "",
    edad: "",
    peso_actual: "",
    estatura: "",
    objetivo: "Pérdida de grasa",
    calorias_objetivo: ""
  });

  const [alimentoForm, setAlimentoForm] = useState({
    nombre: "",
    calorias: "",
    proteinas: "",
    carbohidratos: "",
    grasas: ""
  });

  const [comidaForm, setComidaForm] = useState({ alimento_id: "", cantidad: 1 });
  const [progresoForm, setProgresoForm] = useState({ peso: "", observacion: "" });
  const [solicitudForm, setSolicitudForm] = useState({ tipo: "Comida extra", descripcion: "", estado: "Pendiente" });

  useEffect(() => {
    if (autenticado) cargarDatos();
  }, [autenticado]);

  async function cargarDatos() {
    const { data: c } = await supabase.from("clientes").select("*").order("fecha_registro", { ascending: false });
    const { data: a } = await supabase.from("alimentos").select("*").order("nombre");
    const { data: cm } = await supabase.from("comidas").select("*, alimentos(*)").order("fecha", { ascending: false });
    const { data: p } = await supabase.from("progreso").select("*").order("fecha", { ascending: false });
    const { data: s } = await supabase.from("solicitudes").select("*, clientes(nombre)").order("fecha", { ascending: false });

    setClientes(c || []);
    setAlimentos(a || []);
    setComidas(cm || []);
    setProgreso(p || []);
    setSolicitudes(s || []);

    if (!clienteActivo && c?.length > 0) setClienteActivo(c[0].id);
    if (!clienteEstadisticas && c?.length > 0) setClienteEstadisticas(c[0].id);
  }

  function iniciarSesion(e) {
    e.preventDefault();

    if (login.usuario === ADMIN_USER && login.password === ADMIN_PASS) {
      localStorage.setItem("nutricoach_sesion", "activa");
      setAutenticado(true);
    } else {
      alert("Usuario o contraseña incorrectos.");
    }
  }

  function cerrarSesion() {
    localStorage.removeItem("nutricoach_sesion");
    setAutenticado(false);
  }

  async function agregarCliente(e) {
    e.preventDefault();

    if (!clienteForm.nombre || !clienteForm.edad || !clienteForm.peso_actual || !clienteForm.estatura || !clienteForm.objetivo || !clienteForm.calorias_objetivo) {
      alert("Complete todos los campos del cliente.");
      return;
    }

    await supabase.from("clientes").insert([{
      nombre: clienteForm.nombre.trim(),
      edad: Number(clienteForm.edad),
      peso_inicial: Number(clienteForm.peso_actual),
      peso_actual: Number(clienteForm.peso_actual),
      estatura: Number(clienteForm.estatura),
      objetivo: clienteForm.objetivo,
      calorias_objetivo: Number(clienteForm.calorias_objetivo)
    }]);

    setClienteForm({
      nombre: "",
      edad: "",
      peso_actual: "",
      estatura: "",
      objetivo: "Pérdida de grasa",
      calorias_objetivo: ""
    });

    cargarDatos();
  }

  async function eliminarCliente(id) {
    if (!confirm("¿Desea eliminar este cliente?")) return;
    await supabase.from("clientes").delete().eq("id", id);
    cargarDatos();
  }

  async function agregarAlimento(e) {
    e.preventDefault();

    if (!alimentoForm.nombre || !alimentoForm.calorias) {
      alert("Complete el nombre y las calorías.");
      return;
    }

    await supabase.from("alimentos").insert([{
      nombre: alimentoForm.nombre.trim(),
      calorias: Number(alimentoForm.calorias),
      proteinas: Number(alimentoForm.proteinas || 0),
      carbohidratos: Number(alimentoForm.carbohidratos || 0),
      grasas: Number(alimentoForm.grasas || 0)
    }]);

    setAlimentoForm({ nombre: "", calorias: "", proteinas: "", carbohidratos: "", grasas: "" });
    cargarDatos();
  }

  async function eliminarAlimento(id) {
    if (!confirm("¿Desea eliminar este alimento?")) return;
    await supabase.from("alimentos").delete().eq("id", id);
    cargarDatos();
  }

  async function registrarComida(e) {
    e.preventDefault();

    if (fechaEsFutura(fecha)) {
      alert("No se pueden registrar comidas en fechas futuras.");
      return;
    }

    if (!clienteActivo || !comidaForm.alimento_id || Number(comidaForm.cantidad) <= 0) {
      alert("Seleccione cliente, alimento y cantidad válida.");
      return;
    }

    await supabase.from("comidas").insert([{
      cliente_id: clienteActivo,
      alimento_id: comidaForm.alimento_id,
      fecha,
      cantidad: Number(comidaForm.cantidad)
    }]);

    setComidaForm({ alimento_id: "", cantidad: 1 });
    cargarDatos();
  }

  async function registrarProgreso(e) {
    e.preventDefault();

    if (fechaEsFutura(fecha)) {
      alert("No se puede registrar progreso físico en fechas futuras.");
      return;
    }

    if (!clienteActivo || Number(progresoForm.peso) <= 0) {
      alert("Seleccione cliente e ingrese un peso válido.");
      return;
    }

    await supabase.from("progreso").insert([{
      cliente_id: clienteActivo,
      fecha,
      peso: Number(progresoForm.peso),
      observacion: progresoForm.observacion
    }]);

    await supabase.from("clientes").update({ peso_actual: Number(progresoForm.peso) }).eq("id", clienteActivo);

    setProgresoForm({ peso: "", observacion: "" });
    cargarDatos();
  }

  async function registrarSolicitud(e) {
    e.preventDefault();

    if (fechaEsFutura(fecha)) {
      alert("No se pueden registrar solicitudes en fechas futuras.");
      return;
    }

    if (!clienteActivo || !solicitudForm.descripcion) {
      alert("Seleccione cliente e ingrese la descripción.");
      return;
    }

    await supabase.from("solicitudes").insert([{
      cliente_id: clienteActivo,
      fecha,
      tipo: solicitudForm.tipo,
      descripcion: solicitudForm.descripcion,
      estado: solicitudForm.estado
    }]);

    setSolicitudForm({ tipo: "Comida extra", descripcion: "", estado: "Pendiente" });
    cargarDatos();
  }

  function iniciales(nombre) {
    return nombre.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();
  }

  const cliente = clientes.find(c => c.id === clienteActivo);
  const clienteGrafico = clientes.find(c => c.id === clienteEstadisticas);

  const clientesFiltrados = clientes.filter(c =>
    c.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  const alimentosFiltrados = alimentos.filter(a =>
    a.nombre.toLowerCase().includes(busquedaAlimento.toLowerCase())
  );

  const promedioCalorico = clientes.length
    ? Math.round(clientes.reduce((s, c) => s + Number(c.calorias_objetivo), 0) / clientes.length)
    : 0;

  const promedioPeso = clientes.length
    ? (clientes.reduce((s, c) => s + Number(c.peso_actual), 0) / clientes.length).toFixed(1)
    : 0;

  const objetivosActivos = new Set(clientes.map(c => c.objetivo)).size;

  const comidasCliente = comidas.filter(c => c.cliente_id === clienteActivo);
  const comidasDia = comidasCliente.filter(c => c.fecha === fecha);

  const comidasEstadisticas = comidas.filter(c => c.cliente_id === clienteEstadisticas);
  const comidasDiaEstadisticas = comidasEstadisticas.filter(c => c.fecha === fecha);

  const totalCaloriasDia = comidasDia.reduce((s, c) => s + Number(c.alimentos?.calorias || 0) * Number(c.cantidad), 0);

  const totalProteinas = comidasDiaEstadisticas.reduce((s, c) => s + Number(c.alimentos?.proteinas || 0) * Number(c.cantidad), 0);
  const totalCarbohidratos = comidasDiaEstadisticas.reduce((s, c) => s + Number(c.alimentos?.carbohidratos || 0) * Number(c.cantidad), 0);
  const totalGrasas = comidasDiaEstadisticas.reduce((s, c) => s + Number(c.alimentos?.grasas || 0) * Number(c.cantidad), 0);

  function estadoCalorico() {
    if (!cliente) return "Sin cliente";
    const objetivo = Number(cliente.calorias_objetivo);

    if (totalCaloriasDia < objetivo * 0.9) return "Déficit";
    if (totalCaloriasDia <= objetivo * 1.1) return "En rango";
    return "Excedido";
  }

  const progresoCliente = progreso
    .filter(p => p.cliente_id === clienteActivo)
    .filter(p => fechaHistorial ? p.fecha === fechaHistorial : true)
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  const progresoEstadisticas = progreso
    .filter(p => p.cliente_id === clienteEstadisticas)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

  const caloriasPorFecha = {};
  comidasEstadisticas.forEach(c => {
    caloriasPorFecha[c.fecha] =
      (caloriasPorFecha[c.fecha] || 0) +
      Number(c.alimentos?.calorias || 0) * Number(c.cantidad);
  });

  const caloriasChart = {
    labels: Object.keys(caloriasPorFecha),
    datasets: [
      {
        label: "Calorías consumidas",
        data: Object.values(caloriasPorFecha),
        backgroundColor: "#047857"
      }
    ]
  };

  const pesoChart = {
    labels: progresoEstadisticas.map(p => p.fecha),
    datasets: [
      {
        label: "Peso",
        data: progresoEstadisticas.map(p => p.peso),
        borderColor: "#047857",
        backgroundColor: "#047857",
        tension: 0.35
      }
    ]
  };

  const macroChart = {
    labels: ["Proteínas", "Carbohidratos", "Grasas"],
    datasets: [
      {
        data: [totalProteinas, totalCarbohidratos, totalGrasas],
        backgroundColor: ["#047857", "#2563eb", "#f59e0b"]
      }
    ]
  };

  function exportarCSV() {
    if (!clienteGrafico) return;

    let csv = "Cliente;Fecha;Calorias;Proteinas;Carbohidratos;Grasas\n";
    csv += `${clienteGrafico.nombre};${fecha};${Object.values(caloriasPorFecha).reduce((a, b) => a + b, 0)};${totalProteinas};${totalCarbohidratos};${totalGrasas}\n`;

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `reporte_${clienteGrafico.nombre}.csv`;
    link.click();
  }

  if (!autenticado) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={iniciarSesion}>
          <div className="login-logo">NC</div>
          <h1>NutriCoach</h1>
          <p>Acceso exclusivo para el administrador</p>

          <label>Usuario</label>
          <input value={login.usuario} onChange={e => setLogin({ ...login, usuario: e.target.value })} />

          <label>Contraseña</label>
          <input type="password" value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} />

          <button type="submit">Iniciar sesión</button>
        </form>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-brand">
          <div className="brand-mark">NC</div>
          <div>
            <h1>NutriCoach</h1>
            <p>Panel administrativo nutricional</p>
          </div>
        </div>

        <nav className="top-nav">
          {["Panel principal", "Clientes", "Alimentación", "Seguimiento", "Estadísticas", "Solicitudes"].map(item => (
            <button key={item} className={vista === item ? "active" : ""} onClick={() => setVista(item)}>
              {item}
            </button>
          ))}
        </nav>

        <div className="header-user">
          <div className="user-badge">AD</div>
          <div>
            <strong>Administrador</strong>
            <span>NutriCoach Pro</span>
          </div>
          <button className="logout" onClick={cerrarSesion}>Cerrar sesión</button>
        </div>
      </header>

      <main className="main">
        <section className="hero">
          <div>
            <p className="welcome">Bienvenido de vuelta, Administrador</p>
            <h1>{vista}</h1>
            <span>Resumen general de la gestión nutricional</span>
          </div>

          <div className="hero-actions">
            <div className="date-box">{new Date().toLocaleDateString()}</div>
            <button className="primary" onClick={() => setVista("Clientes")}>Nuevo cliente</button>
          </div>
        </section>

        {vista === "Panel principal" && (
          <>
            <section className="overview-layout">
              <div className="active-client">
                <p>Cliente activo</p>
                <h2>{cliente?.nombre || "Seleccione un cliente"}</h2>
                <div className="active-info">
                  <span>Estado calórico</span>
                  <strong>{estadoCalorico()}</strong>
                </div>
              </div>

              <div className="stats">
                <Stat titulo="Total clientes" valor={clientes.length} detalle="Clientes activos" />
                <Stat titulo="Promedio calórico" valor={promedioCalorico} detalle="kcal por día" />
                <Stat titulo="Objetivos activos" valor={objetivosActivos} detalle="Planes distintos" />
                <Stat titulo="Peso promedio" valor={promedioPeso} detalle="kg registrados" />
              </div>
            </section>

            <section className="dashboard-grid">
              <Panel titulo="Clientes recientes" subtitulo="Últimos registros guardados">
                <TablaClientes clientes={clientes.slice(0, 5)} iniciales={iniciales} eliminarCliente={eliminarCliente} />
              </Panel>

              <Panel titulo="Resumen nutricional" subtitulo="Estado del día seleccionado">
                <div className="summary">
                  <p>Cliente: <strong>{cliente?.nombre || "Seleccione un cliente"}</strong></p>
                  <p>Calorías consumidas: <strong>{totalCaloriasDia}</strong></p>
                  <p>Objetivo diario: <strong>{cliente?.calorias_objetivo || 0}</strong></p>
                  <p>Estado: <strong>{estadoCalorico()}</strong></p>
                </div>
              </Panel>
            </section>
          </>
        )}

        {vista === "Clientes" && (
          <section className="clientes-layout">
            <Panel titulo="Registrar nuevo cliente" subtitulo="Completa la información inicial del cliente">
              <form onSubmit={agregarCliente}>
                <div className="form-grid">
                  <Campo label="Nombre completo" placeholder="Martín Castillo" value={clienteForm.nombre} onChange={v => setClienteForm({ ...clienteForm, nombre: v })} />
                  <Campo label="Edad" type="number" placeholder="20" value={clienteForm.edad} onChange={v => setClienteForm({ ...clienteForm, edad: v })} />
                  <Campo label="Peso actual (kg)" type="number" placeholder="70" value={clienteForm.peso_actual} onChange={v => setClienteForm({ ...clienteForm, peso_actual: v })} />
                  <Campo label="Altura (cm)" type="number" placeholder="170" value={clienteForm.estatura} onChange={v => setClienteForm({ ...clienteForm, estatura: v })} />
                </div>

                <label>
                  Objetivo físico
                  <select value={clienteForm.objetivo} onChange={e => setClienteForm({ ...clienteForm, objetivo: e.target.value })}>
                    <option>Pérdida de grasa</option>
                    <option>Aumento de masa muscular</option>
                    <option>Mantenimiento</option>
                    <option>Mejora de hábitos</option>
                  </select>
                </label>

                <Campo label="Calorías objetivo diarias" type="number" placeholder="1900" value={clienteForm.calorias_objetivo} onChange={v => setClienteForm({ ...clienteForm, calorias_objetivo: v })} />

                <button className="save" type="submit">Guardar cliente</button>
              </form>
            </Panel>

            <Panel titulo="Clientes registrados" subtitulo="Gestiona el seguimiento individual">
              <div className="filters">
                <input placeholder="Buscar cliente..." value={busqueda} onChange={e => setBusqueda(e.target.value)} />
                <select value={clienteActivo} onChange={e => setClienteActivo(e.target.value)}>
                  <option value="">Seleccionar cliente</option>
                  {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>

              <TablaClientes clientes={clientesFiltrados} iniciales={iniciales} eliminarCliente={eliminarCliente} />
            </Panel>
          </section>
        )}

        {vista === "Alimentación" && (
          <section className="alimentacion-layout">
            <Panel titulo="Registrar alimento" subtitulo="Base nutricional usada para calcular comidas">
              <form onSubmit={agregarAlimento}>
                <Campo label="Nombre del alimento" placeholder="Ej: Arroz integral" value={alimentoForm.nombre} onChange={v => setAlimentoForm({ ...alimentoForm, nombre: v })} />

                <div className="nutrition-grid">
                  <Campo label="Calorías (kcal)" type="number" placeholder="Ej: 130" value={alimentoForm.calorias} onChange={v => setAlimentoForm({ ...alimentoForm, calorias: v })} />
                  <Campo label="Proteínas (g)" type="number" placeholder="Ej: 2.7" value={alimentoForm.proteinas} onChange={v => setAlimentoForm({ ...alimentoForm, proteinas: v })} />
                  <Campo label="Carbohidratos (g)" type="number" placeholder="Ej: 28" value={alimentoForm.carbohidratos} onChange={v => setAlimentoForm({ ...alimentoForm, carbohidratos: v })} />
                  <Campo label="Grasas (g)" type="number" placeholder="Ej: 0.3" value={alimentoForm.grasas} onChange={v => setAlimentoForm({ ...alimentoForm, grasas: v })} />
                </div>

                <button className="save" type="submit">Guardar alimento</button>
              </form>
            </Panel>

            <Panel titulo="Registrar comida diaria" subtitulo="Asigna alimentos a un cliente y fecha">
              <form onSubmit={registrarComida}>
                <div className="meal-grid">
                  <SelectorCliente clientes={clientes} clienteActivo={clienteActivo} setClienteActivo={setClienteActivo} />
                  <Campo label="Fecha" type="date" value={fecha} onChange={setFecha} />

                  <label>
                    Alimento
                    <select value={comidaForm.alimento_id} onChange={e => setComidaForm({ ...comidaForm, alimento_id: e.target.value })}>
                      <option value="">Seleccionar alimento</option>
                      {alimentos.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                    </select>
                  </label>

                  <Campo label="Cantidad" type="number" value={comidaForm.cantidad} onChange={v => setComidaForm({ ...comidaForm, cantidad: v })} />
                </div>

                <button className="save" type="submit">Agregar comida</button>
              </form>
            </Panel>

            <Panel titulo="Alimentos registrados" subtitulo="Consulta y elimina alimentos almacenados">
              <div className="food-table-header">
                <input placeholder="Buscar alimento..." value={busquedaAlimento} onChange={e => setBusquedaAlimento(e.target.value)} />
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Alimento</th>
                    <th>Calorías (kcal)</th>
                    <th>Proteínas (g)</th>
                    <th>Carbohidratos (g)</th>
                    <th>Grasas (g)</th>
                    <th>Acción</th>
                  </tr>
                </thead>

                <tbody>
                  {alimentosFiltrados.map(a => (
                    <tr key={a.id}>
                      <td><strong>{a.nombre}</strong></td>
                      <td>{a.calorias}</td>
                      <td>{a.proteinas}</td>
                      <td>{a.carbohidratos}</td>
                      <td>{a.grasas}</td>
                      <td><button className="delete" onClick={() => eliminarAlimento(a.id)}>Eliminar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </section>
        )}

        {vista === "Seguimiento" && (
          <section className="two-columns">
            <Panel titulo="Registrar progreso físico" subtitulo="Guarda el peso y observaciones del cliente">
              <form onSubmit={registrarProgreso}>
                <SelectorCliente clientes={clientes} clienteActivo={clienteActivo} setClienteActivo={setClienteActivo} />
                <Campo label="Fecha" type="date" value={fecha} onChange={setFecha} />
                <Campo label="Peso actual" type="number" placeholder="70" value={progresoForm.peso} onChange={v => setProgresoForm({ ...progresoForm, peso: v })} />

                <label>
                  Observación
                  <textarea value={progresoForm.observacion} onChange={e => setProgresoForm({ ...progresoForm, observacion: e.target.value })}></textarea>
                </label>

                <button className="save" type="submit">Guardar progreso</button>
              </form>
            </Panel>

            <Panel titulo="Historial personalizado" subtitulo="Filtra por fecha y consulta el progreso reciente primero">
              <Campo label="Buscar por fecha" type="date" value={fechaHistorial} onChange={setFechaHistorial} />
              <button className="primary" onClick={() => setFechaHistorial("")}>Mostrar todo</button>

              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Peso</th>
                    <th>Observación</th>
                  </tr>
                </thead>
                <tbody>
                  {progresoCliente.map(p => (
                    <tr key={p.id}>
                      <td>{p.fecha}</td>
                      <td>{p.peso} kg</td>
                      <td>{p.observacion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </section>
        )}

        {vista === "Estadísticas" && (
          <>
            <Panel titulo="Cliente analizado" subtitulo="Selecciona el cliente cuyas estadísticas deseas consultar">
              <SelectorCliente clientes={clientes} clienteActivo={clienteEstadisticas} setClienteActivo={setClienteEstadisticas} />
              <p className="summary">
                Las gráficas mostradas corresponden a: <strong>{clienteGrafico?.nombre || "ningún cliente seleccionado"}</strong>
              </p>
            </Panel>

            <section className="charts-grid">
              <Panel titulo="Calorías por fecha" subtitulo="Consumo calórico registrado del cliente seleccionado">
                <Bar data={caloriasChart} />
              </Panel>

              <Panel titulo="Evolución del peso" subtitulo="Historial físico del cliente seleccionado">
                <Line data={pesoChart} />
              </Panel>

              <Panel titulo="Macronutrientes del día" subtitulo="Distribución nutricional del cliente seleccionado">
                <Doughnut data={macroChart} />
                <button className="save" onClick={exportarCSV}>Exportar reporte CSV</button>
              </Panel>
            </section>
          </>
        )}

        {vista === "Solicitudes" && (
          <section className="two-columns">
            <Panel titulo="Registrar solicitud" subtitulo="Solicitud comunicada por el cliente al entrenador">
              <form onSubmit={registrarSolicitud}>
                <SelectorCliente clientes={clientes} clienteActivo={clienteActivo} setClienteActivo={setClienteActivo} />
                <Campo label="Fecha" type="date" value={fecha} onChange={setFecha} />

                <label>
                  Tipo
                  <select value={solicitudForm.tipo} onChange={e => setSolicitudForm({ ...solicitudForm, tipo: e.target.value })}>
                    <option>Comida extra</option>
                    <option>Nuevo alimento</option>
                    <option>Cambio de peso</option>
                    <option>Observación</option>
                  </select>
                </label>

                <label>
                  Estado
                  <select value={solicitudForm.estado} onChange={e => setSolicitudForm({ ...solicitudForm, estado: e.target.value })}>
                    <option>Pendiente</option>
                    <option>Aprobada</option>
                    <option>Rechazada</option>
                  </select>
                </label>

                <label>
                  Descripción
                  <textarea value={solicitudForm.descripcion} onChange={e => setSolicitudForm({ ...solicitudForm, descripcion: e.target.value })}></textarea>
                </label>

                <button className="save" type="submit">Guardar solicitud</button>
              </form>
            </Panel>

            <Panel titulo="Solicitudes registradas" subtitulo="Comunicación cliente-entrenador">
              <table>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {solicitudes.map(s => (
                    <tr key={s.id}>
                      <td>{s.clientes?.nombre}</td>
                      <td>{s.fecha}</td>
                      <td>{s.tipo}</td>
                      <td>{s.estado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </section>
        )}
      </main>
    </div>
  );
}

function Panel({ titulo, subtitulo, children }) {
  return (
    <section className="panel">
      <div className="panel-title">
        <h2>{titulo}</h2>
        <p>{subtitulo}</p>
      </div>
      {children}
    </section>
  );
}

function Stat({ titulo, valor, detalle }) {
  return (
    <div className="stat-card">
      <h3>{titulo}</h3>
      <strong>{valor}</strong>
      <p>{detalle}</p>
    </div>
  );
}

function Campo({ label, type = "text", placeholder = "", value, onChange }) {
  return (
    <label>
      {label}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        max={type === "date" ? new Date().toISOString().slice(0, 10) : undefined}
        onChange={e => onChange(e.target.value)}
      />
    </label>
  );
}

function SelectorCliente({ clientes, clienteActivo, setClienteActivo }) {
  return (
    <label>
      Cliente
      <select value={clienteActivo} onChange={e => setClienteActivo(e.target.value)}>
        <option value="">Seleccionar cliente</option>
        {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
      </select>
    </label>
  );
}

function TablaClientes({ clientes, iniciales, eliminarCliente }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Cliente</th>
          <th>Edad</th>
          <th>Peso actual</th>
          <th>Objetivo</th>
          <th>Calorías</th>
          <th>Acción</th>
        </tr>
      </thead>
      <tbody>
        {clientes.map(c => (
          <tr key={c.id}>
            <td>
              <div className="client-cell">
                <div className="mini-avatar">{iniciales(c.nombre)}</div>
                <strong>{c.nombre}</strong>
              </div>
            </td>
            <td>{c.edad} años</td>
            <td>{c.peso_actual} kg</td>
            <td>{c.objetivo}</td>
            <td>{c.calorias_objetivo} kcal</td>
            <td><button className="delete" onClick={() => eliminarCliente(c.id)}>Eliminar</button></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default App;