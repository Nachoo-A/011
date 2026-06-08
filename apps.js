import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// SUPABASE
const supabaseClient = createClient(
    "https://htfdnisdbpcubsllfyxa.supabase.co",
    "sb_publishable_DXDgp0rhvyYw_gF8mdcIVg_QW1dJ9Jo"
);

// DOM
const lista = document.getElementById("lista");
const alerta = document.getElementById("alerta");
const buscador = document.getElementById("buscador");

let productos = [];

/* =========================
   INICIO SEGURO
========================= */
function iniciarApp() {

    console.log("JS CARGADO OK");

    const btn = document.getElementById("agregarBtn");

    if (btn) {
        btn.onclick = agregarProducto;
    }

    if (buscador) {
        buscador.oninput = render;
    }

    cargarProductos();
    realtime();
}

/* asegura carga correcta */
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarApp);
} else {
    iniciarApp();
}

/* =========================
   CARGAR PRODUCTOS
========================= */
async function cargarProductos() {

    const { data, error } = await supabaseClient
        .from("stock")
        .select("*")
        .order("id");

    if (error) {
        console.error(error);
        return;
    }

    productos = data || [];
    render();
}

/* =========================
   AGREGAR PRODUCTO
========================= */
async function agregarProducto() {

    const nombre = document.getElementById("nombre").value.trim();
    const categoria = document.getElementById("categoria").value.trim();
    const cantidad = Number(document.getElementById("cantidad").value);

    if (!nombre || !categoria || isNaN(cantidad)) {
        alert("Completa todos los campos");
        return;
    }

    const { error } = await supabaseClient
        .from("stock")
        .insert([{ nombre, categoria, cantidad }]);

    if (error) {
        console.error(error);
        alert(error.message);
        return;
    }

    document.getElementById("nombre").value = "";
    document.getElementById("categoria").value = "";
    document.getElementById("cantidad").value = "";

    cargarProductos();
}

/* =========================
   ELIMINAR
========================= */
async function eliminar(id) {

    await supabaseClient
        .from("stock")
        .delete()
        .eq("id", id);

    cargarProductos();
}

/* =========================
   MODIFICAR
========================= */
async function modificar(id, cantidad) {

    await supabaseClient
        .from("stock")
        .update({ cantidad })
        .eq("id", id);

    cargarProductos();
}

/* =========================
   RENDER
========================= */
function render() {

    const filtro = (buscador?.value || "").toLowerCase();

    lista.innerHTML = "";

    let bajos = [];

    (productos || [])
        .filter(p =>
            p.nombre.toLowerCase().includes(filtro) ||
            p.categoria.toLowerCase().includes(filtro)
        )
        .forEach(p => {

            if (p.cantidad <= 5) bajos.push(p.nombre);

            lista.innerHTML += `
            <div class="producto">
                <div>
                    <b>${p.nombre}</b><br>
                    ${p.categoria} - ${p.cantidad}
                </div>
                <div>
                    <button onclick="sumar(${p.id},${p.cantidad})">➕</button>
                    <button onclick="restar(${p.id},${p.cantidad})">➖</button>
                    <button onclick="eliminar(${p.id})">❌</button>
                </div>
            </div>
            `;
        });

    alerta.innerHTML = bajos.length
        ? "Stock bajo: " + bajos.join(", ")
        : "";

    alerta.classList.toggle("oculto", bajos.length === 0);
}

/* =========================
   GLOBALES
========================= */
window.sumar = (id, c) => modificar(id, c + 1);
window.restar = (id, c) => modificar(id, Math.max(0, c - 1));
window.eliminar = eliminar;

/* =========================
   REALTIME
========================= */
function realtime() {

    supabaseClient
        .channel("stock")
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "stock"
        }, () => cargarProductos())
        .subscribe();
}

/* =========================
   PDF PROFESIONAL
========================= */
window.exportarPDF = function () {

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const fecha = new Date().toLocaleDateString();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("STOCK DE PRODUCTOS", 10, 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("Fecha: " + fecha, 10, 22);

    let y = 35;

    doc.setFont("bold");
    doc.text("Producto", 10, y);
    doc.text("Categoria", 80, y);
    doc.text("Cantidad", 150, y);

    doc.line(10, y + 2, 200, y + 2);

    y += 10;

    doc.setFont("normal");

    productos.forEach(p => {

        doc.text(String(p.nombre), 10, y);
        doc.text(String(p.categoria), 80, y);
        doc.text(String(p.cantidad), 150, y);

        y += 10;

        if (y > 280) {
            doc.addPage();
            y = 20;
        }
    });

    doc.save("stock.pdf");
};

/* =========================
   WHATSAPP
========================= */
window.compartirWhatsApp = function () {

    const mensaje = encodeURIComponent(
        "📦 Te envío el stock en PDF. Descárgalo desde el botón."
    );

    window.open(`https://wa.me/?text=${mensaje}`, "_blank");
};