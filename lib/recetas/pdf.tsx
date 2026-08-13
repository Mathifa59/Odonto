import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";

const estilos = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica" },
  membrete: { marginBottom: 20, borderBottom: 1, borderColor: "#333", paddingBottom: 12 },
  clinicaNombre: { fontSize: 18, fontWeight: "bold" },
  clinicaMeta: { fontSize: 9, color: "#555", marginTop: 2 },
  titulo: { fontSize: 14, fontWeight: "bold", marginBottom: 12, textAlign: "center" },
  filaDatos: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  etiqueta: { fontWeight: "bold" },
  seccion: { marginTop: 16, marginBottom: 8 },
  seccionTitulo: { fontSize: 11, fontWeight: "bold", marginBottom: 6 },
  item: {
    marginBottom: 8,
    paddingBottom: 8,
    borderBottom: 1,
    borderColor: "#eee",
  },
  itemMedicamento: { fontWeight: "bold", fontSize: 12 },
  itemDetalle: { fontSize: 10, color: "#333", marginTop: 2 },
  indicaciones: { marginTop: 4, fontSize: 10 },
  pie: { marginTop: 40, fontSize: 9, color: "#777", textAlign: "center" },
});

export interface RecetaPdfData {
  clinicaNombre: string;
  clinicaRuc: string | null;
  odontologoNombre: string;
  pacienteNombre: string;
  pacienteDocumento: string;
  fecha: string;
  indicaciones: string | null;
  items: Array<{
    medicamento: string;
    presentacion: string | null;
    dosis: string | null;
    frecuencia: string | null;
    duracion: string | null;
  }>;
}

function RecetaDocumento({ data }: { data: RecetaPdfData }) {
  return (
    <Document>
      <Page size="A4" style={estilos.page}>
        <View style={estilos.membrete}>
          <Text style={estilos.clinicaNombre}>{data.clinicaNombre}</Text>
          {data.clinicaRuc && <Text style={estilos.clinicaMeta}>RUC: {data.clinicaRuc}</Text>}
          <Text style={estilos.clinicaMeta}>Odontólogo(a): {data.odontologoNombre}</Text>
        </View>

        <Text style={estilos.titulo}>RECETA MÉDICA</Text>

        <View style={estilos.filaDatos}>
          <Text>
            <Text style={estilos.etiqueta}>Paciente: </Text>
            {data.pacienteNombre}
          </Text>
          <Text>
            <Text style={estilos.etiqueta}>Fecha: </Text>
            {data.fecha}
          </Text>
        </View>
        <View style={estilos.filaDatos}>
          <Text>
            <Text style={estilos.etiqueta}>Documento: </Text>
            {data.pacienteDocumento}
          </Text>
        </View>

        <View style={estilos.seccion}>
          <Text style={estilos.seccionTitulo}>Medicamentos</Text>
          {data.items.map((item, i) => (
            <View key={i} style={estilos.item}>
              <Text style={estilos.itemMedicamento}>
                {i + 1}. {item.medicamento}
                {item.presentacion ? ` — ${item.presentacion}` : ""}
              </Text>
              <Text style={estilos.itemDetalle}>
                {[item.dosis, item.frecuencia, item.duracion].filter(Boolean).join(" · ")}
              </Text>
            </View>
          ))}
        </View>

        {data.indicaciones && (
          <View style={estilos.seccion}>
            <Text style={estilos.seccionTitulo}>Indicaciones</Text>
            <Text style={estilos.indicaciones}>{data.indicaciones}</Text>
          </View>
        )}

        <Text style={estilos.pie}>
          Generado por Odonto — documento de uso clínico, no constituye factura.
        </Text>
      </Page>
    </Document>
  );
}

export async function generarRecetaPdf(data: RecetaPdfData): Promise<Buffer> {
  return renderToBuffer(<RecetaDocumento data={data} />);
}
