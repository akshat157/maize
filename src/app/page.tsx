import MaizeCanvas from "@/components/maize-canvas";

export default function Home() {
  return (
    <div className="font-sans flex items-center justify-center min-h-screen">
      <main className="flex justify-center items-center p-8 w-full">
        <MaizeCanvas />
      </main>
    </div>
  );
}
