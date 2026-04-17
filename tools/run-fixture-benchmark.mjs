const endpoint = process.env.ASPER_HALO_BENCHMARK_URL ?? "http://127.0.0.1:5173/benchmark";
const locale = process.env.ASPER_HALO_BENCHMARK_LOCALE ?? "en";

const response = await fetch(endpoint, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ locale })
});

if (!response.ok) {
  console.error(`Benchmark request failed: ${response.status}`);
  console.error(await response.text());
  process.exit(1);
}

const benchmark = await response.json();
console.log(JSON.stringify(benchmark, null, 2));

if (benchmark.summary.fail > 0) {
  process.exit(1);
}
