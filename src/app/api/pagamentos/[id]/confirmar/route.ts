// A real payment provider has not been connected yet. Never turn an input
// supplied by the payer into a confirmed financial transaction.
export async function POST() {
  return Response.json(
    { error: "Pagamento automático indisponível. Contacte o suporte para transferência bancária." },
    { status: 503 },
  );
}
