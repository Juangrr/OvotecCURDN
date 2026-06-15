import { useState, useEffect } from "react";

// ─── CONFIGURACIÓN DEEPSEEK (reemplazar con tu clave) ─────────────────────────
const DEEPSEEK_API_KEY = "sk-23bf582018704e1ab7f873c7fb2f4495";

// ─── H&N BROWN NICK PRODUCTION STANDARD (Semanas 19–90) ──────────────────────
const HN_STANDARD = {
  19: { postura:  5.0, peso_huevo: 45.0, consumo:  90 },
  20: { postura: 38.0, peso_huevo: 50.0, consumo:  95 },
  21: { postura: 70.0, peso_huevo: 53.0, consumo: 100 },
  22: { postura: 88.0, peso_huevo: 55.5, consumo: 105 },
  23: { postura: 92.0, peso_huevo: 57.5, consumo: 108 },
  24: { postura: 93.5, peso_huevo: 59.0, consumo: 110 },
  25: { postura: 94.5, peso_huevo: 60.5, consumo: 112 },
  26: { postura: 95.0, peso_huevo: 61.5, consumo: 113 },
  27: { postura: 95.2, peso_huevo: 62.5, consumo: 114 },
  28: { postura: 95.0, peso_huevo: 63.0, consumo: 114 },
  30: { postura: 94.5, peso_huevo: 64.0, consumo: 115 },
  32: { postura: 94.0, peso_huevo: 64.2, consumo: 115 },
  34: { postura: 93.5, peso_huevo: 64.5, consumo: 115 },
  36: { postura: 93.0, peso_huevo: 64.8, consumo: 115 },
  38: { postura: 92.5, peso_huevo: 65.0, consumo: 115 },
  40: { postura: 92.0, peso_huevo: 65.0, consumo: 115 },
  42: { postura: 91.5, peso_huevo: 65.0, consumo: 115 },
  44: { postura: 91.0, peso_huevo: 65.0, consumo: 114 },
  46: { postura: 90.5, peso_huevo: 65.0, consumo: 114 },
  48: { postura: 90.0, peso_huevo: 65.0, consumo: 114 },
  50: { postura: 89.5, peso_huevo: 65.0, consumo: 113 },
  52: { postura: 89.0, peso_huevo: 65.0, consumo: 113 },
  54: { postura: 88.5, peso_huevo: 65.0, consumo: 113 },
  56: { postura: 88.0, peso_huevo: 65.0, consumo: 113 },
  58: { postura: 87.5, peso_huevo: 65.0, consumo: 112 },
  60: { postura: 87.0, peso_huevo: 65.0, consumo: 112 },
  62: { postura: 86.5, peso_huevo: 65.0, consumo: 112 },
  64: { postura: 86.0, peso_huevo: 65.0, consumo: 111 },
  66: { postura: 85.5, peso_huevo: 65.0, consumo: 111 },
  68: { postura: 85.0, peso_huevo: 65.0, consumo: 111 },
  70: { postura: 84.5, peso_huevo: 65.0, consumo: 110 },
  72: { postura: 84.0, peso_huevo: 65.0, consumo: 110 },
  74: { postura: 83.0, peso_huevo: 65.0, consumo: 109 },
  76: { postura: 82.0, peso_huevo: 65.0, consumo: 109 },
  78: { postura: 81.0, peso_huevo: 65.0, consumo: 108 },
  80: { postura: 80.0, peso_huevo: 65.0, consumo: 108 },
  82: { postura: 79.0, peso_huevo: 65.0, consumo: 107 },
  84: { postura: 78.0, peso_huevo: 65.0, consumo: 106 },
  86: { postura: 77.0, peso_huevo: 65.0, consumo: 106 },
  88: { postura: 76.0, peso_huevo: 65.0, consumo: 105 },
  90: { postura: 75.0, peso_huevo: 65.0, consumo: 105 },
};

function getHNStandard(semana) {
  const keys = Object.keys(HN_STANDARD).map(Number).sort((a,b)=>a-b);
  const clamp = Math.min(Math.max(semana, keys[0]), keys[keys.length-1]);
  let lo=keys[0], hi=keys[keys.length-1];
  for(let i=0;i<keys.length-1;i++) if(keys[i]<=clamp && keys[i+1]>=clamp) { lo=keys[i]; hi=keys[i+1]; break; }
  if(lo===hi) return HN_STANDARD[lo];
  const t=(clamp-lo)/(hi-lo);
  const a=HN_STANDARD[lo], b=HN_STANDARD[hi];
  return {
    postura: +(a.postura + t*(b.postura - a.postura)).toFixed(1),
    peso_huevo: +(a.peso_huevo + t*(b.peso_huevo - a.peso_huevo)).toFixed(1),
    consumo: Math.round(a.consumo + t*(b.consumo - a.consumo))
  };
}

// ─── API (Google Sheets) – sin cambios ───────────────────────────────────────
const API_URL = "https://script.google.com/macros/s/AKfycbwEzVzS4gpEKch8H7jNnNao2ULMemCoSnqS8qQ4qrr2xoViWLnMZM8xh6y61TjclL8W/exec";
async function apiGet(action, params={}) {
  const url=new URL(API_URL);
  url.searchParams.set("action",action);
  Object.entries(params).forEach(([k,v])=> v!==undefined && url.searchParams.set(k,v));
  const res=await fetch(url); return res.json();
}
async function apiPost(action, data) {
  const res=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action,data})});
  if(!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
async function loadLote()        { try{ return await apiGet("getLoteActivo"); }catch{ return null; } }
async function loadLotes()       { try{ const d=await apiGet("getLotes"); return Array.isArray(d)?d:[]; }catch{ return []; } }
async function activarLote(id)   { try{ const r=await apiPost("setLoteActivo",{id_lote:id}); return r.lote||null; }catch{ return null; } }
async function saveLote(lote)    { try{ const r=await apiPost("saveLote",lote); return r.lote||null; }catch{ return null; } }
async function loadRecords(id)   { try{ return id?await apiGet("getRecords",{id_lote:id}):[]; }catch{ return []; } }
async function saveRecord(entry) { try{ const r=await apiPost("saveRecord",entry); return r.record||null; }catch{ return null; } }

// ─── UTILS ───────────────────────────────────────────────────────────────────
const TODAY = new Date().toISOString().slice(0,10);
function semanaDeVida(lote, fechaRegistro) {
  const dias = (new Date(fechaRegistro) - new Date(lote.fecha_ingreso))/86400000;
  return Number(lote.edad_inicio_semanas||19) + Math.max(0, Math.floor(dias/7));
}
function calcTHI(tempMax, humedad) {
  const t=Number(tempMax), h=Number(humedad);
  if(!t||!h) return null;
  return +(0.8*t + (h/100)*(t-14.4)+46.4).toFixed(1);
}
function thiStatus(thi) {
  if(!thi) return {label:"N/D", color:"#888"};
  if(thi<72) return {label:`THI ${thi} · Sin estrés`, color:"#22c55e"};
  if(thi<77) return {label:`THI ${thi} · Estrés leve`, color:"#f59e0b"};
  if(thi<82) return {label:`THI ${thi} · Estrés moderado`, color:"#f97316"};
  return {label:`THI ${thi} · ESTRÉS SEVERO`, color:"#ef4444"};
}
function diffColor(val, std) {
  if(!val||!std) return "#888";
  const pct=((val-std)/std)*100;
  if(Math.abs(pct)<3) return "#f59e0b";
  return pct>0?"#22c55e":"#ef4444";
}

// ─── PESAJE DE HUEVOS POR MÓDULO (LOCALSTORAGE) ──────────────────────────────
const EGG_WEIGHT_KEY = "ovotec_egg_weights";
async function loadEggWeights() {
  try {
    const r = await window.storage?.get(EGG_WEIGHT_KEY, true);
    return r ? JSON.parse(r.value) : [];
  } catch { return []; }
}
async function saveEggWeights(records) {
  try { await window.storage?.set(EGG_WEIGHT_KEY, JSON.stringify(records), true); } catch {}
}
// Fallback localStorage si no existe window.storage
if(!window.storage) {
  window.storage = {
    get: (key) => { const v=localStorage.getItem(key); return v?{value:v}:null; },
    set: (key,val) => localStorage.setItem(key,val)
  };
}

// ─── PROMPT PARA DEEPSEEK (sin cambios) ──────────────────────────────────────
function buildPrompt(tipo, {lote,records,mortAcum,huevosAcum,semana,std,caDocena}) {
  const last = records[records.length-1];
  if(!last) return "";
  const avesVivas = Number(lote.num_aves)-mortAcum;
  const lastPostura = last.gallinas_vivas ? ((Number(last.huevos_total||0)/Number(last.gallinas_vivas))*100).toFixed(1) : "N/D";
  const rotoPct = Number(last.huevos_total)>0 ? ((Number(last.rotos||0)/Number(last.huevos_total))*100).toFixed(1) : "0";
  const mortPct = ((mortAcum/Number(lote.num_aves))*100).toFixed(2);
  const consumoGAve = (last.consumo_kg && last.gallinas_vivas) ? ((Number(last.consumo_kg)*1000)/Number(last.gallinas_vivas)).toFixed(0) : "N/D";
  const thi = calcTHI(last.temp_max, last.humedad);
  if(tipo==="diario") {
    return `Actúa como especialista técnico en producción de gallinas ponedoras línea H&N Brown Nick. La granja CURDN se encuentra en Armero-Guayabal, Tolima, Colombia (clima cálido-húmedo tropical).

DATOS DEL DÍA (${last.fecha} – semana de producción ${semana}):
- Gallinas vivas: ${last.gallinas_vivas || avesVivas} de ${lote.num_aves} iniciales
- Postura del día: ${lastPostura}% (estándar H&N sem ${semana}: ${std?.postura}%)
- Huevos totales: ${last.huevos_total||0} | Rotos: ${last.rotos||0} (${rotoPct}% — límite <1%)
- Clasificación: Jumbo:${last.jumbo||0} | Extra:${last.extra||0} | AA:${last.aa||0} | A:${last.a_cat||0} | B:${last.b_cat||0} | C:${last.c_cat||0}
- Mortalidad hoy: ${last.mortalidad_dia||0} | Acumulada: ${mortPct}%
- Consumo: ${consumoGAve} g/ave/día (estándar: ${std?.consumo} g)
- Agua: ${last.agua_litros||"N/D"} L
- Temperatura: ${last.temp_max||"N/D"}°C máx / ${last.temp_min||"N/D"}°C mín | Humedad: ${last.humedad||"N/D"}%
- THI: ${thi||"N/D"}
- pH: ${last.ph_agua||"N/D"} | Cloro: ${last.cloro_agua||"N/D"} ppm
- Evento sanitario: ${last.evento||"Ninguno"}
- Observaciones: ${last.observaciones||"Sin novedades"}

Genera un informe técnico diario conciso con:
1. ✅ Lo que funciona bien (respaldado en los datos)
2. ⚠️ Lo que preocupa (justificado técnicamente)
3. 🔧 Tres acciones concretas y prioritarias para mañana`;
  }
  const ultimos7 = records.slice(-7);
  const lineas = ultimos7.map(r => {
    const g = Number(r.gallinas_vivas)||1;
    const p = ((Number(r.huevos_total||0)/g)*100).toFixed(1);
    const t = calcTHI(r.temp_max, r.humedad);
    return `  ${r.fecha}: postura ${p}%, mort_día ${r.mortalidad_dia||0}, temp_max ${r.temp_max||"?"}°C, THI ${t||"?"}`;
  }).join("\n");
  return `Actúa como especialista técnico en producción de gallinas ponedoras línea H&N Brown Nick, granja CURDN, Armero-Guayabal.

DATOS SEMANALES – Semana ${semana}:
${lineas}

MÉTRICAS ACUMULADAS (${lote.nombre}):
- Aves iniciales: ${lote.num_aves} | Vivas: ${Number(lote.num_aves)-mortAcum}
- Mortalidad acum.: ${mortPct}% (${mortAcum} aves)
- Huevos total lote: ${huevosAcum}
- CA/docena acum.: ${caDocena} kg/docena
- Estándar postura sem ${semana}: ${std?.postura}%
- Consumo estándar: ${std?.consumo} g/ave/día

Genera informe semanal estructurado:
1. 📊 Resumen ejecutivo
2. 📈 Evaluación de tendencia de postura vs estándar H&N
3. ⚠️ Alertas críticas (estrés térmico, agua, mortalidad, calidad huevo)
4. 🔮 Predicción para próxima semana
5. 🔧 Cinco acciones prioritarias`;
}

function generarInformeLocal({tipo, lote, records, mortAcum, huevosAcum, semana, std, caDocena}) {
  const last = records[records.length-1];
  if(!last) return "Sin registros suficientes.";
  const avesVivas = Number(lote.num_aves)-mortAcum;
  const posturaReal = last.gallinas_vivas ? ((Number(last.huevos_total||0)/Number(last.gallinas_vivas))*100).toFixed(2) : "N/D";
  const rotoPct = Number(last.huevos_total)>0 ? ((Number(last.rotos||0)/Number(last.huevos_total))*100).toFixed(1) : "0";
  const mortPct = ((mortAcum/Number(lote.num_aves))*100).toFixed(2);
  const consumoGAve = (last.consumo_kg && last.gallinas_vivas) ? ((Number(last.consumo_kg)*1000)/Number(last.gallinas_vivas)).toFixed(0) : "-";
  const thi = calcTHI(last.temp_max, last.humedad);
  const thiSt = thiStatus(thi);
  const alertas = [];
  if(std?.postura && Number(posturaReal) < std.postura*0.97) alertas.push(`Postura (${posturaReal}%) debajo del estándar (${std.postura}%)`);
  if(Number(rotoPct)>1) alertas.push(`Huevos rotos (${rotoPct}%) superan límite <1%`);
  if(thi && thi>=77) alertas.push(`THI ${thi}: estrés térmico. Temp ${last.temp_max}°C / hum ${last.humedad}%`);
  if(Number(last.ph_agua) && (Number(last.ph_agua)<6 || Number(last.ph_agua)>7.5)) alertas.push(`pH fuera de rango (${last.ph_agua})`);
  if(Number(last.cloro_agua)<0.5 && last.cloro_agua!=="") alertas.push(`Cloro bajo (${last.cloro_agua} ppm) mínimo 0.5`);
  if(Number(mortPct)>5) alertas.push(`Mortalidad acumulada alta (${mortPct}%)`);
  if(std?.consumo && consumoGAve!=="-" && Number(consumoGAve) < std.consumo*0.95) alertas.push(`Consumo bajo (${consumoGAve} g vs ${std.consumo} g)`);
  const titulo = tipo==="semanal" ? "📊 INFORME SEMANAL OVOTEC CURDN" : "📋 INFORME DEL ÚLTIMO DÍA";
  return `${titulo}
═════════════════════════════════════
🐔 LOTE: ${lote.nombre||"Sin nombre"} · ${lote.linea||"H&N Brown Nick"}
Aves iniciales: ${lote.num_aves||"-"} | Vivas: ${avesVivas}
Semana producción: ${semana}
📌 PRODUCCIÓN
Postura: ${posturaReal}% (estándar ${std?.postura||"-"}%) ${Number(posturaReal)>=(std?.postura||0)?"▲":"▼"}
Huevos hoy: ${last.huevos_total||0} | Clasif: J${last.jumbo||0} E${last.extra||0} AA${last.aa||0} A${last.a_cat||0} B${last.b_cat||0} C${last.c_cat||0}
Rotos: ${last.rotos||0} (${rotoPct}%) ${Number(rotoPct)>1?"⚠️":"✅"}
Huevos acumulados: ${huevosAcum.toLocaleString("es")}
🍽️ NUTRICIÓN: Consumo/ave: ${consumoGAve} g (estándar ${std?.consumo||"-"} g) · CA/docena: ${caDocena} kg
🌡️ AMBIENTE: Temp ${last.temp_max||"-"}/${last.temp_min||"-"}°C · Hum ${last.humedad||"-"}% · ${thiSt.label}
💧 AGUA: pH ${last.ph_agua||"-"} · Cloro ${last.cloro_agua||"-"} ppm
📉 MORTALIDAD: Hoy ${last.mortalidad_dia||0} · Acum ${mortAcum} (${mortPct}%)
⚠️ ALERTAS: ${alertas.length ? alertas.map(a=>`• ${a}`).join("\n") : "Ninguna"}
✅ RECOMENDACIONES: Revisar estrés térmico si THI>77, ajustar cloro, recolectar huevos 3 veces/día, registrar peso semanal.
📝 OBSERVACIONES: ${last.observaciones||"Sin novedades"}${last.evento?` · Evento: ${last.evento}`:""}`;
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN APP – OVOTEC CURDN
// ═════════════════════════════════════════════════════════════════════════════
export default function OvotecCURDN() {
  const [screen, setScreen] = useState("login");
  const [user, setUser] = useState(null);
  const [lote, setLote] = useState(null);
  const [lotes, setLotes] = useState([]);
  const [records, setRecords] = useState([]);
  const [eggWeights, setEggWeights] = useState([]);
  const [tab, setTab] = useState("registro");
  const [loading, setLoading] = useState(true);
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    fecha: TODAY, cubiculo: "Todo el galpón", gallinas_vivas: "", huevos_total: "",
    jumbo:"0", extra:"0", aa:"0", a_cat:"0", b_cat:"0", c_cat:"0", rotos:"0",
    mortalidad_dia:"0", consumo_kg:"", agua_litros:"", temp_max:"", temp_min:"", humedad:"",
    ph_agua:"", cloro_agua:"", evento:"", observaciones:""
  });

  const [eggForm, setEggForm] = useState({
    fecha: TODAY,
    modulo: "",
    num_huevos: "",
    peso_total_kg: "",
    peso_promedio_g: "",
    postura_estimada: "",
    observaciones: ""
  });
  const [modules, setModules] = useState([]);

  useEffect(() => {
    (async () => {
      const [l, todos, ew] = await Promise.all([loadLote(), loadLotes(), loadEggWeights()]);
      setLotes(todos);
      if(l) {
        setLote(l);
        const r = await loadRecords(l.id_lote);
        setRecords(r);
        const numMod = parseInt(l.num_cubiculos) || 6;
        setModules(Array.from({length: numMod}, (_,i) => `Cubículo ${i+1}`));
      }
      setEggWeights(ew);
      setLoading(false);
    })();
  }, []);

  if(loading) return <div style={styles.loadCenter}><span style={styles.spinner}>⏳</span> Cargando OVOTEC CURDN...</div>;
  if(screen==="login") return <LoginScreen onLogin={u=>{ setUser(u); setScreen(lote?"main":"setup"); }} />;
  if(screen==="setup") return <SetupScreen onSave={async l=>{ const saved=await saveLote(l); if(saved){ setLote(saved); setLotes(prev=>[saved,...prev.filter(x=>String(x.id_lote)!==String(saved.id_lote))]); setRecords([]); setScreen("main"); } else alert("Error guardando lote."); }} />;

  const mortAcum = records.reduce((s,r)=>s+Number(r.mortalidad_dia||0),0);
  const consumoAcumKg = records.reduce((s,r)=>s+Number(r.consumo_kg||0),0);
  const huevosAcum = records.reduce((s,r)=>s+Number(r.huevos_total||0),0);
  const lastRecord = records[records.length-1] || null;
  const avesVivas = (lote?.num_aves||0)-mortAcum;
  const semana = lote ? semanaDeVida(lote, form.fecha) : 19;
  const std = getHNStandard(semana);
  const lastPostura = lastRecord?.gallinas_vivas ? ((Number(lastRecord.huevos_total||0)/Number(lastRecord.gallinas_vivas))*100).toFixed(1) : "-";
  const caDocena = consumoAcumKg>0 && huevosAcum>0 ? (consumoAcumKg/(huevosAcum/12)).toFixed(3) : "-";
  const lastTHI = lastRecord ? calcTHI(lastRecord.temp_max, lastRecord.humedad) : null;
  const thiSt = thiStatus(lastTHI);

  async function handleSave() {
    if(!lote?.id_lote) { alert("No hay lote activo."); return; }
    const g = Number(form.gallinas_vivas) || avesVivas;
    const h = Number(form.huevos_total) || 0;
    const posturaCalc = g>0 ? +((h/g)*100).toFixed(2) : 0;
    const entry = {...form, id_lote: lote.id_lote, semana, postura_dia: posturaCalc, registrado_por: user.nombre, rol: user.rol, timestamp: new Date().toISOString()};
    const savedRec = await saveRecord(entry);
    if(!savedRec) { alert("No se pudo guardar el registro."); return; }
    setRecords(prev=>[...prev, savedRec]);
    setForm(f=>({...f, gallinas_vivas:"", huevos_total:"", jumbo:"0", extra:"0", aa:"0", a_cat:"0", b_cat:"0", c_cat:"0", rotos:"0", mortalidad_dia:"0", consumo_kg:"", agua_litros:"", temp_max:"", temp_min:"", humedad:"", ph_agua:"", cloro_agua:"", evento:"", observaciones:""}));
    setSaved(true); setTimeout(()=>setSaved(false),2500);
  }

  async function handleSaveEggWeight() {
    if(!lote) { alert("No hay lote activo"); return; }
    let pesoProm = eggForm.peso_promedio_g;
    if(eggForm.peso_total_kg && eggForm.num_huevos) {
      const pesoTotalGr = parseFloat(eggForm.peso_total_kg)*1000;
      pesoProm = (pesoTotalGr / parseInt(eggForm.num_huevos)).toFixed(1);
    }
    if(!pesoProm || isNaN(pesoProm)) { alert("Ingrese peso promedio (g) o peso total + número de huevos"); return; }
    const entry = {
      id: Date.now(), id_lote: lote.id_lote, fecha: eggForm.fecha, modulo: eggForm.modulo,
      num_huevos: parseInt(eggForm.num_huevos)||0, peso_total_kg: eggForm.peso_total_kg?parseFloat(eggForm.peso_total_kg):null,
      peso_promedio_g: parseFloat(pesoProm), postura_estimada: eggForm.postura_estimada?parseFloat(eggForm.postura_estimada):null,
      observaciones: eggForm.observaciones, registrado_por: user.nombre, timestamp: new Date().toISOString()
    };
    const updated = [...eggWeights, entry];
    await saveEggWeights(updated);
    setEggWeights(updated);
    setEggForm({fecha: TODAY, modulo: modules[0]||"", num_huevos: "", peso_total_kg: "", peso_promedio_g: "", postura_estimada: "", observaciones: ""});
    setSaved(true); setTimeout(()=>setSaved(false),2000);
  }
  async function deleteEggWeight(id) {
    const updated = eggWeights.filter(w=>w.id!==id);
    await saveEggWeights(updated);
    setEggWeights(updated);
  }

  async function handleAI(tipo) {
    setAiLoading(true); setAiText(""); setTab("ia");
    if(records.length===0) { setAiText("⚠️ Ingresa al menos un registro diario antes de generar el informe."); setAiLoading(false); return; }
    const params = { lote, records, mortAcum, huevosAcum, semana, std, caDocena };
    try {
      const prompt = buildPrompt(tipo, params);
      const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${DEEPSEEK_API_KEY}` },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            { role: "system", content: "Eres especialista en gallinas ponedoras H&N Brown Nick, clima tropical. Genera informes concisos y accionables." },
            { role: "user", content: prompt }
          ],
          max_tokens: 1000, temperature: 0.7
        })
      });
      if(!response.ok) throw new Error("DeepSeek API error");
      const data = await response.json();
      const txt = data.choices?.[0]?.message?.content || "";
      setAiText(txt);
    } catch(e) {
      console.error(e);
      setAiText(generarInformeLocal({ tipo, ...params }));
    }
    setAiLoading(false);
    try { await apiPost("saveInforme", { id_lote: lote?.id_lote||"", fecha: TODAY, tipo, informe: "generado", generado_por: user?.nombre||"" }); } catch {}
  }

  async function handleVerLote(l) { setLote(l); const r=await loadRecords(l.id_lote); setRecords(r); setTab("historial"); }
  async function handleActivarLote(l) { const activo = await activarLote(l.id_lote); const final = activo || {...l, activo:true}; setLote(final); setLotes(prev=>prev.map(x=>({...x, activo: String(x.id_lote)===String(final.id_lote)}))); const r=await loadRecords(final.id_lote); setRecords(r); setTab("registro"); }

  const set = key => v => setForm(p=>({...p,[key]:v}));
  const totalClasif = ["jumbo","extra","aa","a_cat","b_cat","c_cat","rotos"].reduce((s,k)=>s+Number(form[k]||0),0);
  const totalHuevos = Number(form.huevos_total||0);
  const clasifOk = !totalHuevos || Math.abs(totalClasif-totalHuevos)<=1;
  const formTHI = calcTHI(form.temp_max, form.humedad);
  const formTHISt = thiStatus(formTHI);
  const lastWeightsByModule = {};
  eggWeights.filter(w=>w.id_lote===lote?.id_lote).forEach(w=>{ if(!lastWeightsByModule[w.modulo] || new Date(w.fecha)>new Date(lastWeightsByModule[w.modulo].fecha)) lastWeightsByModule[w.modulo]=w; });
  const avgWeightLastWeek = (()=>{ const oneWeekAgo=new Date(); oneWeekAgo.setDate(oneWeekAgo.getDate()-7); const recent=eggWeights.filter(w=>w.id_lote===lote?.id_lote && new Date(w.fecha)>=oneWeekAgo); if(recent.length===0) return null; const sum=recent.reduce((s,w)=>s+w.peso_promedio_g,0); return (sum/recent.length).toFixed(1); })();

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div style={styles.headerLeft}><span style={styles.logo}>🥚</span><div><div style={styles.appName}>OVOTEC CURDN</div><div style={styles.loteTag}>{lote?`${lote.nombre} · ${lote.num_aves} aves · ${lote.linea||"H&N Brown Nick"}`:"Sin lote activo"}</div></div></div>
        <div style={styles.headerRight}><span style={styles.userBadge}>{user?.rol==="profesor"?"👨‍🏫":"🎓"} {user?.nombre}</span><button style={styles.btnSm} onClick={()=>{setLote(null);setScreen("setup");}}>+ Nuevo lote</button></div>
      </header>

      <div style={styles.kpiBar}>
        {[
          {icon:"🥚",label:"Postura hoy", val:lastPostura!=="-"?`${lastPostura}%`:"-", unit:`est. ${std.postura}%`, color:lastPostura!=="-"?diffColor(Number(lastPostura),std.postura):C.green},
          {icon:"🐔",label:"Aves vivas", val:avesVivas, unit:"aves", color:C.green},
          {icon:"📉",label:"Mortalidad acum.", val:`${((mortAcum/(lote?.num_aves||1))*100).toFixed(1)}%`, unit:`${mortAcum} aves`, color: mortAcum>0?"#f59e0b":C.green},
          {icon:"📅",label:"Semana prod.", val:semana, unit:"sem.", color:C.green},
          {icon:"🌡️",label: thiSt.label.split("·")[1]?.trim()||"Estado térmico", val:lastTHI||"-", unit:"THI", color:thiSt.color},
          {icon:"🍳",label:"Prod. acumulada", val:huevosAcum.toLocaleString("es"), unit:"huevos", color:C.green},
          {icon:"🌾",label:"CA / docena", val:caDocena, unit:"kg/doc", color:C.green},
          {icon:"📏",label:"Peso huevo (prom)", val:avgWeightLastWeek?`${avgWeightLastWeek} g`:"-", unit:`est. ${std.peso_huevo} g`, color:avgWeightLastWeek?diffColor(parseFloat(avgWeightLastWeek),std.peso_huevo):C.dim},
          {icon:"📋",label:"Registros", val:records.length, unit:"días", color:C.dim}
        ].map(k=><div key={k.label} style={styles.kpi}><span style={styles.kpiIcon}>{k.icon}</span><span style={{...styles.kpiVal,color:k.color}}>{k.val} <small style={styles.kpiUnit}>{k.unit}</small></span><span style={styles.kpiLabel}>{k.label}</span></div>)}
      </div>

      <nav style={styles.tabs}>
        {[
          {id:"registro", label:"📝 Registro diario"},
          {id:"historial", label:"📊 Historial"},
          {id:"lotes", label:"🐣 Lotes"},
          {id:"pesaje", label:"📏 Peso semanal"},
          {id:"ia", label:"🤖 Análisis IA"}
        ].map(t=><button key={t.id} style={{...styles.tab, ...(tab===t.id?styles.tabActive:{})}} onClick={()=>setTab(t.id)}>{t.label}</button>)}
      </nav>

      <main style={styles.main}>
        {tab==="registro" && (
          <div style={styles.formWrap}>
            <div style={styles.stdBar}>
              <span style={styles.stdTitle}>H&N Brown Nick · Semana {semana}</span>
              {[
                {label:"Postura esperada", val:`${std.postura}%`},
                {label:"Peso del huevo", val:`${std.peso_huevo} g`},
                {label:"Consumo/ave/día", val:`${std.consumo} g`}
              ].map(r=><div key={r.label} style={styles.stdItem}><span style={styles.stdLabel}>{r.label}</span><span style={styles.stdVal}>{r.val}</span></div>)}
            </div>
            <div style={styles.subHeader}>📋 Datos generales del día</div>
            <div style={styles.formGrid}>
              <Field label="Fecha" value={form.fecha} type="date" onChange={set("fecha")} />
              <Field label="Cubículo / zona" value={form.cubiculo} onChange={set("cubiculo")} placeholder="Ej: Cub 3 o Todo" />
              <Field label="Gallinas vivas" value={form.gallinas_vivas} type="number" placeholder={`Estimado: ${avesVivas}`} hint={`Iniciales: ${lote?.num_aves||"-"} · Mort.acum: ${mortAcum}`} onChange={set("gallinas_vivas")} />
              <Field label="Huevos totales" value={form.huevos_total} type="number" onChange={set("huevos_total")} hint={form.huevos_total && (form.gallinas_vivas||avesVivas)?`Postura: ${((Number(form.huevos_total)/(Number(form.gallinas_vivas)||avesVivas))*100).toFixed(1)}%`:""} hintColor={form.huevos_total?diffColor((Number(form.huevos_total)/(Number(form.gallinas_vivas)||avesVivas||1))*100, std.postura):"#888"} />
            </div>
            <div style={styles.subHeader}>🥚 Clasificación de huevos</div>
            <div style={styles.formGrid}>
              {[
                {key:"jumbo",label:"Jumbo (>73g)"},{key:"extra",label:"Extra (67-73g)"},{key:"aa",label:"AA (60-66g)"},{key:"a_cat",label:"A (53-59g)"},{key:"b_cat",label:"B (46-52g)"},{key:"c_cat",label:"C (<46g)"},{key:"rotos",label:"Rotos / descarte"}
              ].map(({key,label})=><Field key={key} label={label} value={form[key]} type="number" onChange={set(key)} />)}
              <div style={styles.field}><label style={styles.fieldLabel}>Total clasificado (verificar)</label><div style={{...styles.input, color:clasifOk?"#22c55e":"#ef4444", fontWeight:700}}>{totalClasif} huevos {!totalHuevos?"":clasifOk?"✅":`⚠️ (esperado ${totalHuevos})`}</div></div>
            </div>
            <div style={styles.subHeader}>🍽️ Nutrición · 🌡️ Ambiente · 💧 Agua</div>
            <div style={styles.formGrid}>
              <Field label="Mortalidad día" value={form.mortalidad_dia} type="number" onChange={set("mortalidad_dia")} />
              <Field label="Consumo alimento (kg)" value={form.consumo_kg} type="number" placeholder={std?`Est.: ${(std.consumo*avesVivas/1000).toFixed(1)} kg`:""} onChange={set("consumo_kg")} />
              <Field label="Consumo agua (L)" value={form.agua_litros} type="number" onChange={set("agua_litros")} />
              <Field label="Temp máxima (°C)" value={form.temp_max} type="number" onChange={set("temp_max")} />
              <Field label="Temp mínima (°C)" value={form.temp_min} type="number" onChange={set("temp_min")} />
              <Field label="Humedad (%)" value={form.humedad} type="number" onChange={set("humedad")} hint={formTHI?formTHISt.label:""} hintColor={formTHI?formTHISt.color:"#888"} />
              <Field label="pH agua" value={form.ph_agua} type="number" placeholder="6.0-7.5" onChange={set("ph_agua")} hint={form.ph_agua?(Number(form.ph_agua)>=6&&Number(form.ph_agua)<=7.5?"✅ En rango":"⚠️ Fuera"):""} hintColor={form.ph_agua?(Number(form.ph_agua)>=6&&Number(form.ph_agua)<=7.5?"#22c55e":"#ef4444"):"#888"} />
              <Field label="Cloro residual (ppm)" value={form.cloro_agua} type="number" placeholder="0.5-1.0" onChange={set("cloro_agua")} hint={form.cloro_agua?(Number(form.cloro_agua)>=0.5&&Number(form.cloro_agua)<=1.5?"✅ En rango":"⚠️ Fuera"):""} hintColor={form.cloro_agua?(Number(form.cloro_agua)>=0.5&&Number(form.cloro_agua)<=1.5?"#22c55e":"#ef4444"):"#888"} />
              <div style={styles.fieldFull}><label style={styles.fieldLabel}>Evento sanitario</label><input style={styles.input} value={form.evento} placeholder="Vacunación, tratamiento..." onChange={e=>setForm(p=>({...p,evento:e.target.value}))} /></div>
              <div style={styles.fieldFull}><label style={styles.fieldLabel}>Observaciones</label><textarea style={styles.textarea} rows={3} value={form.observaciones} placeholder="Comportamiento, infraestructura..." onChange={e=>setForm(p=>({...p,observaciones:e.target.value}))} /></div>
            </div>
            <div style={styles.saveLine}><button style={styles.btnPrimary} onClick={handleSave}>{saved?"✅ Guardado":"💾 Guardar registro"}</button><span style={styles.saveHint}>Semana {semana} · Aves vivas: {avesVivas} · Mort acum: {mortAcum}</span></div>
          </div>
        )}

        {tab==="historial" && (
          <div>{records.length===0?<div style={styles.empty}>Sin registros aún.</div>:
            <div style={styles.tableWrap}><table style={styles.table}><thead><tr>{["Fecha","Sem","Cub","Aves","Huevos","Postura%","AA%","A%","Rotos%","Mort","Cons.kg","Temp","THI","pH","Cl-","Registró"].map(h=><th key={h} style={styles.th}>{h}</th>)}</tr></thead>
            <tbody>{[...records].reverse().map((r,i)=>{ const g=Number(r.gallinas_vivas)||1; const h=Number(r.huevos_total||0); const post=((h/g)*100).toFixed(1); const rot=h>0?((Number(r.rotos||0)/h)*100).toFixed(1):"0.0"; const aaPct=h>0?((Number(r.aa||0)/h)*100).toFixed(0):"0"; const aPct=h>0?((Number(r.a_cat||0)/h)*100).toFixed(0):"0"; const thi=calcTHI(r.temp_max,r.humedad); const rStd=getHNStandard(r.semana||semana); return (
            <tr key={i} style={i%2===0?styles.trEven:{}}><td style={styles.td}>{r.fecha}</td><td style={styles.tdC}>{r.semana}</td><td style={styles.td}>{r.cubiculo||"-"}</td><td style={styles.tdC}>{r.gallinas_vivas||"-"}</td><td style={styles.tdC}>{h}</td><td style={{...styles.tdC,color:diffColor(Number(post),rStd.postura),fontWeight:700}}>{post}%</td><td style={styles.tdC}>{aaPct}%</td><td style={styles.tdC}>{aPct}%</td><td style={{...styles.tdC,color:Number(rot)>1?"#ef4444":"#22c55e"}}>{rot}%</td><td style={styles.tdC}>{r.mortalidad_dia||0}</td><td style={styles.tdC}>{r.consumo_kg||"-"}</td><td style={styles.tdC}>{r.temp_max&&r.temp_min?`${r.temp_max}/${r.temp_min}`:"-"}</td><td style={{...styles.tdC,color:thiStatus(thi).color}}>{thi||"-"}</td><td style={{...styles.tdC,color:r.ph_agua&&(Number(r.ph_agua)<6||Number(r.ph_agua)>7.5)?"#ef4444":"#22c55e"}}>{r.ph_agua||"-"}</td><td style={{...styles.tdC,color:r.cloro_agua&&Number(r.cloro_agua)<0.5?"#ef4444":"#22c55e"}}>{r.cloro_agua||"-"}</td><td style={styles.td}>{r.registrado_por}</td></tr>)})}</tbody></table></div>}</div>
        )}

        {tab==="lotes" && (
          <div><div style={styles.sectionHeader}><div><h2 style={styles.sectionTitle}>🐣 Historial de lotes</h2><p style={styles.sectionHint}>Consulta, activa o crea lotes de ponedoras H&N Brown Nick.</p></div><button style={styles.btnPrimary} onClick={()=>{setLote(null);setScreen("setup");}}>+ Nuevo lote</button></div>
          {lotes.length===0?<div style={styles.empty}>No hay lotes registrados.</div>:
          <div style={styles.tableWrap}><table style={styles.table}><thead><tr>{["Estado","Nombre","Aves","Línea","Edad inicio","Ingreso","Proveedor","Acciones"].map(h=><th key={h} style={styles.th}>{h}</th>)}</tr></thead>
          <tbody>{[...lotes].reverse().map((l,i)=>{ const activo=String(l.activo).toLowerCase()==="true"||String(l.id_lote)===String(lote?.id_lote); return (
            <tr key={l.id_lote||i} style={i%2===0?styles.trEven:{}}><td style={styles.tdC}>{activo?"✅ Activo":"—"}</td><td style={styles.td}>{l.nombre||"-"}</td><td style={styles.tdC}>{l.num_aves||"-"}</td><td style={styles.td}>{l.linea||"H&N Brown Nick"}</td><td style={styles.tdC}>{l.edad_inicio_semanas?`Sem. ${l.edad_inicio_semanas}`:"-"}</td><td style={styles.td}>{l.fecha_ingreso||"-"}</td><td style={styles.td}>{l.proveedor||"-"}</td><td style={styles.td}><div style={styles.actionRow}><button style={styles.btnSm} onClick={()=>handleVerLote(l)}>Ver registros</button>{!activo&&<button style={styles.btnSm} onClick={()=>handleActivarLote(l)}>Activar</button>}</div></td></tr>)})}</tbody></table></div>}</div>
        )}

        {tab==="pesaje" && (
          <div style={styles.formWrap}>
            <div style={styles.subHeader}>🥚 Registro semanal de peso de huevos por módulo</div>
            <div style={styles.formGrid}>
              <Field label="Fecha" value={eggForm.fecha} type="date" onChange={v=>setEggForm({...eggForm, fecha: v})} />
              <Field label="Módulo" value={eggForm.modulo} type="select" options={modules} onChange={v=>setEggForm({...eggForm, modulo: v})} />
              <Field label="Número de huevos muestreados" value={eggForm.num_huevos} type="number" onChange={v=>setEggForm({...eggForm, num_huevos: v})} />
              <Field label="Peso total de la muestra (kg)" value={eggForm.peso_total_kg} type="number" step="0.01" placeholder="Ej: 6.25" onChange={v=>setEggForm({...eggForm, peso_total_kg: v})} hint="Opcional si ingresas peso promedio" />
              <Field label="Peso promedio (g)" value={eggForm.peso_promedio_g} type="number" step="0.1" placeholder="Ej: 62.5" onChange={v=>setEggForm({...eggForm, peso_promedio_g: v})} hint="Se calcula automático si das peso total" />
              <Field label="Postura estimada (%)" value={eggForm.postura_estimada} type="number" step="0.1" placeholder="Opcional" onChange={v=>setEggForm({...eggForm, postura_estimada: v})} />
              <div style={styles.fieldFull}><label style={styles.fieldLabel}>Observaciones</label><textarea style={styles.textarea} rows={2} value={eggForm.observaciones} onChange={e=>setEggForm({...eggForm, observaciones: e.target.value})} placeholder="Estado de cáscara, uniformidad..." /></div>
            </div>
            <div style={styles.saveLine}><button style={styles.btnPrimary} onClick={handleSaveEggWeight}>{saved?"✅ Guardado":"💾 Guardar pesaje semanal"}</button></div>
            <div style={{marginTop:24}}><div style={styles.subHeader}>📜 Historial de pesajes por módulo</div>
            {eggWeights.filter(w=>w.id_lote===lote?.id_lote).length===0?<div style={styles.empty}>No hay registros de peso aún.</div>:
            <div style={styles.tableWrap}><table style={styles.table}><thead><tr>{["Fecha","Módulo","Huevos","Peso promedio (g)","Postura %","Registró","Acciones"].map(h=><th key={h} style={styles.th}>{h}</th>)}</tr></thead>
            <tbody>{[...eggWeights].filter(w=>w.id_lote===lote?.id_lote).sort((a,b)=>new Date(b.fecha)-new Date(a.fecha)).map(w=><tr key={w.id}><td style={styles.td}>{w.fecha}</td><td style={styles.td}>{w.modulo}</td><td style={styles.tdC}>{w.num_huevos}</td><td style={{...styles.tdC, color: diffColor(w.peso_promedio_g, std.peso_huevo)}}>{w.peso_promedio_g} g</td><td style={styles.tdC}>{w.postura_estimada?`${w.postura_estimada}%`:"-"}</td><td style={styles.td}>{w.registrado_por}</td><td style={styles.tdC}><button style={styles.btnSm} onClick={()=>deleteEggWeight(w.id)}>🗑️</button></td></tr>)}</tbody></table></div>}
            </div>
            <div style={{marginTop:24}}><div style={styles.subHeader}>📊 Último pesaje por módulo</div><div style={{display:"flex", flexWrap:"wrap", gap:12, marginTop:8}}>{Object.entries(lastWeightsByModule).map(([mod,w])=><div key={mod} style={{background:C.card, padding:"8px 12px", borderRadius:6, border:`1px solid ${C.border}`}}><strong>{mod}</strong><br/>📅 {w.fecha}<br/>⚖️ {w.peso_promedio_g} g <span style={{color:diffColor(w.peso_promedio_g, std.peso_huevo)}}>({w.peso_promedio_g>=std.peso_huevo?"▲":"▼"})</span><br/>{w.postura_estimada && `🥚 Postura: ${w.postura_estimada}%`}</div>)}</div></div>
          </div>
        )}

        {tab==="ia" && (
          <div style={styles.iaWrap}>
            <div style={styles.iaBtns}><button style={styles.btnIA} onClick={()=>handleAI("diario")} disabled={aiLoading||!lastRecord}>{aiLoading?"⏳ Analizando con DeepSeek...":"📋 Informe del último día"}</button><button style={styles.btnIA} onClick={()=>handleAI("semanal")} disabled={aiLoading||records.length<2}>{aiLoading?"⏳ Analizando con DeepSeek...":"📊 Informe semanal completo"}</button></div>
            <p style={styles.iaHint}>{records.length===0?"⚠️ Ingresa al menos un día de datos antes de generar informe.":`${records.length} registro(s) · Semana ${semana} · Lote: ${lote?.nombre||"—"}`}</p>
            {aiLoading&&<div style={styles.iaLoading}><span style={{fontSize:30}}>🤖</span><p>DeepSeek está analizando el lote...</p></div>}
            {aiText&&!aiLoading&&<div style={styles.iaResult}><div style={styles.iaResultHeader}>📋 Informe técnico generado · {new Date().toLocaleString("es-CO")}<button style={styles.btnCopy} onClick={()=>navigator.clipboard.writeText(aiText)}>Copiar</button></div><pre style={styles.iaText}>{aiText}</pre></div>}
          </div>
        )}
      </main>
    </div>
  );
}

// ─── COMPONENTES AUXILIARES ──────────────────────────────────────────────────
function Field({ label, value, type, onChange, placeholder, hint, hintColor, options }) {
  if(type==="select" && options) {
    return (
      <div style={styles.field}>
        <label style={styles.fieldLabel}>{label}</label>
        <select style={styles.input} value={value} onChange={e=>onChange(e.target.value)}>
          {options.map(opt=><option key={opt} value={opt}>{opt}</option>)}
        </select>
        {hint && <span style={{...styles.fieldHint, color:hintColor||"#888"}}>{hint}</span>}
      </div>
    );
  }
  return (
    <div style={styles.field}>
      <label style={styles.fieldLabel}>{label}</label>
      <input style={styles.input} type={type||"text"} value={value} placeholder={placeholder||""} onChange={e=>onChange(e.target.value)} step={type==="number"? (label.includes("kg")?"0.01":"1") : undefined} />
      {hint && <span style={{...styles.fieldHint, color:hintColor||"#888"}}>{hint}</span>}
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [nombre, setNombre]=useState("");
  const [rol, setRol]=useState("estudiante");
  return (
    <div style={styles.loginWrap}>
      <div style={styles.loginCard}>
        <div style={styles.loginLogo}>🥚</div>
        <h1 style={styles.loginTitle}>OVOTEC CURDN</h1>
        <p style={styles.loginSub}>Sistema de manejo técnico con IA para gallinas ponedoras<br />Granja CURDN · Universidad del Tolima · Armero-Guayabal</p>
        <input style={styles.loginInput} placeholder="Tu nombre completo" value={nombre} onChange={e=>setNombre(e.target.value)} />
        <div style={styles.rolRow}>{["estudiante","profesor"].map(r=><button key={r} style={{...styles.rolBtn, ...(rol===r?styles.rolBtnActive:{})}} onClick={()=>setRol(r)}>{r==="profesor"?"👨‍🏫 Profesor":"🎓 Estudiante"}</button>)}</div>
        <button style={{...styles.btnPrimary, width:"100%", marginTop:12}} disabled={!nombre.trim()} onClick={()=>onLogin({nombre:nombre.trim(), rol})}>Ingresar al sistema</button>
        <p style={styles.loginNote}>Los datos son compartidos entre todos los usuarios de la granja CURDN.</p>
      </div>
    </div>
  );
}

function SetupScreen({ onSave }) {
  const [form, setForm]=useState({ nombre:"", num_aves:"", edad_inicio_semanas:"42", linea:"H&N Brown Nick", fecha_ingreso:TODAY, num_cubiculos:"6", proveedor:"", observaciones:"" });
  const campos=[
    {label:"Nombre del lote (ej: Ponedoras CURDN – Mayo 2026)", key:"nombre"},
    {label:"Número inicial de gallinas", key:"num_aves", type:"number"},
    {label:"Edad en semanas al ingresar (ej: 42)", key:"edad_inicio_semanas", type:"number"},
    {label:"Línea genética", key:"linea"},
    {label:"Fecha de ingreso del lote", key:"fecha_ingreso", type:"date"},
    {label:"Número de cubículos del galpón", key:"num_cubiculos", type:"number"},
    {label:"Proveedor / origen de las aves", key:"proveedor"}
  ];
  return (
    <div style={styles.loginWrap}>
      <div style={{...styles.loginCard, maxWidth:500}}>
        <div style={styles.loginLogo}>🐣</div>
        <h2 style={styles.loginTitle}>Nuevo lote de ponedoras</h2>
        <p style={styles.loginSub}>Ingresa los datos de inicio del lote</p>
        {campos.map(c=><div key={c.key} style={{marginBottom:10}}><label style={styles.fieldLabel}>{c.label}</label><input style={styles.loginInput} type={c.type||"text"} value={form[c.key]} onChange={e=>setForm(p=>({...p,[c.key]:e.target.value}))} /></div>)}
        <button style={{...styles.btnPrimary, width:"100%", marginTop:8}} disabled={!form.nombre || !form.num_aves || !form.edad_inicio_semanas} onClick={()=>onSave(form)}>Crear lote e iniciar registro</button>
        <p style={styles.loginNote}>El estándar H&N Brown Nick se cargará automáticamente según la semana de edad ingresada.</p>
      </div>
    </div>
  );
}

// ─── ESTILOS (sin cambios, solo asegurar que coincida con el componente) ─────
const C = {
  bg: "#0d1a10", card: "#13201a", border: "#1e3025", green: "#4ade80",
  greenDim: "#22c55e", accent: "#86efac", text: "#e2f5e8", dim: "#5a8a6a",
  muted: "#2d4d38", danger: "#ef4444", warn: "#f59e0b"
};

const styles = {
  app: { minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'DM Mono', 'Fira Mono', 'Courier New', monospace", fontSize: 13 },
  loadCenter: { display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", color: C.dim, gap: 8 },
  spinner: { fontSize: 24 },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: `1px solid ${C.border}`, background: C.card, position: "sticky", top: 0, zIndex: 10 },
  headerLeft: { display: "flex", alignItems: "center", gap: 12 },
  logo: { fontSize: 28 },
  appName: { fontWeight: 700, fontSize: 15, color: C.accent, letterSpacing: "0.06em" },
  loteTag: { fontSize: 11, color: C.dim, marginTop: 1 },
  headerRight: { display: "flex", alignItems: "center", gap: 8 },
  userBadge: { background: C.border, borderRadius: 20, padding: "3px 10px", fontSize: 12, color: C.text },
  btnSm: { background: "transparent", border: `1px solid ${C.muted}`, color: C.dim, borderRadius: 4, padding: "4px 10px", cursor: "pointer", fontSize: 11 },
  kpiBar: { display: "flex", gap: 0, overflowX: "auto", background: C.card, borderBottom: `1px solid ${C.border}` },
  kpi: { display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 14px", minWidth: 88, borderRight: `1px solid ${C.border}`, flexShrink: 0 },
  kpiIcon: { fontSize: 15, marginBottom: 2 },
  kpiVal: { fontWeight: 700, fontSize: 15, color: C.green },
  kpiUnit: { fontWeight: 400, fontSize: 10, color: C.dim },
  kpiLabel: { fontSize: 10, color: C.dim, marginTop: 1, textAlign: "center" },
  tabs: { display: "flex", gap: 0, borderBottom: `1px solid ${C.border}`, background: C.card, overflowX: "auto" },
  tab: { padding: "10px 20px", background: "transparent", border: "none", color: C.dim, cursor: "pointer", fontSize: 13, borderBottom: "2px solid transparent", whiteSpace: "nowrap" },
  tabActive: { color: C.accent, borderBottom: `2px solid ${C.accent}` },
  main: { padding: "20px", maxWidth: 980, margin: "0 auto" },
  sectionHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, marginBottom: 16, flexWrap: "wrap" },
  sectionTitle: { margin: 0, color: C.accent, fontSize: 18 },
  sectionHint: { margin: "4px 0 0", color: C.dim, fontSize: 11 },
  subHeader: { fontSize: 12, color: C.accent, letterSpacing: "0.06em", borderBottom: `1px solid ${C.border}`, paddingBottom: 6, marginBottom: 4, marginTop: 6 },
  actionRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  formWrap: { display: "flex", flexDirection: "column", gap: 14 },
  formGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 },
  field: { display: "flex", flexDirection: "column", gap: 4 },
  fieldFull: { gridColumn: "1/-1", display: "flex", flexDirection: "column", gap: 4 },
  fieldLabel: { fontSize: 11, color: C.dim, letterSpacing: "0.08em", textTransform: "uppercase" },
  fieldHint: { fontSize: 10, marginTop: 2 },
  input: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 4, padding: "8px 10px", color: C.text, fontSize: 13, outline: "none", fontFamily: "inherit" },
  textarea: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 4, padding: "8px 10px", color: C.text, fontSize: 13, outline: "none", fontFamily: "inherit", resize: "vertical" },
  stdBar: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, padding: "10px 14px", display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center" },
  stdTitle: { fontWeight: 700, color: C.accent, fontSize: 12, letterSpacing: "0.06em", marginRight: 4 },
  stdItem: { display: "flex", flexDirection: "column" },
  stdLabel: { fontSize: 10, color: C.dim },
  stdVal: { fontSize: 13, color: C.green, fontWeight: 600 },
  saveLine: { display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", paddingTop: 8 },
  btnPrimary: { background: C.greenDim, color: "#000", fontWeight: 700, border: "none", borderRadius: 5, padding: "10px 20px", cursor: "pointer", fontSize: 13, fontFamily: "inherit" },
  saveHint: { fontSize: 11, color: C.dim },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 12 },
  th: { padding: "8px 10px", textAlign: "left", borderBottom: `1px solid ${C.border}`, color: C.dim, fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", background: C.card, whiteSpace: "nowrap" },
  td: { padding: "7px 10px", borderBottom: `1px solid ${C.border}`, color: C.text, whiteSpace: "nowrap" },
  tdC: { padding: "7px 10px", borderBottom: `1px solid ${C.border}`, color: C.text, textAlign: "center", whiteSpace: "nowrap" },
  trEven: { background: "#0f1a12" },
  empty: { textAlign: "center", color: C.dim, padding: "60px 0", fontSize: 14 },
  iaWrap: { display: "flex", flexDirection: "column", gap: 14 },
  iaBtns: { display: "flex", gap: 10, flexWrap: "wrap" },
  btnIA: { background: C.card, border: `1px solid ${C.greenDim}`, color: C.green, borderRadius: 5, padding: "10px 18px", cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: 600 },
  iaHint: { fontSize: 11, color: C.dim },
  iaLoading: { display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "40px 0", color: C.dim },
  iaResult: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" },
  iaResultHeader: { background: C.border, padding: "8px 14px", fontSize: 11, color: C.dim, display: "flex", justifyContent: "space-between", alignItems: "center" },
  btnCopy: { background: "transparent", border: `1px solid ${C.muted}`, color: C.dim, borderRadius: 3, padding: "2px 8px", cursor: "pointer", fontSize: 11 },
  iaText: { padding: "16px", fontSize: 13, lineHeight: 1.7, color: C.text, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0, overflowX: "auto" },
  loginWrap: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, padding: 20 },
  loginCard: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 32, maxWidth: 380, width: "100%", display: "flex", flexDirection: "column", gap: 10 },
  loginLogo: { fontSize: 40, textAlign: "center" },
  loginTitle: { textAlign: "center", fontSize: 22, fontWeight: 700, color: C.accent, margin: 0 },
  loginSub: { textAlign: "center", fontSize: 12, color: C.dim, lineHeight: 1.5, margin: 0 },
  loginInput: { background: C.bg, border: `1px solid ${C.border}`, borderRadius: 4, padding: "10px 12px", color: C.text, fontSize: 13, outline: "none", fontFamily: "inherit", width: "100%", boxSizing: "border-box" },
  rolRow: { display: "flex", gap: 8 },
  rolBtn: { flex: 1, background: "transparent", border: `1px solid ${C.border}`, color: C.dim, borderRadius: 4, padding: "8px 0", cursor: "pointer", fontSize: 12, fontFamily: "inherit" },
  rolBtnActive: { background: C.muted, border: `1px solid ${C.greenDim}`, color: C.green, fontWeight: 700 },
  loginNote: { fontSize: 10, color: C.muted, textAlign: "center", margin: 0 }
};
