export function downloadQuizCertificate(params: {
  playerName: string;
  subjectName: string;
  score: number;
  total: number;
  pct: number;
  difficulty: string;
}) {
  if (typeof window === "undefined") return;

  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 840;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Dark luxury background
  const bg = ctx.createLinearGradient(0, 0, 1200, 840);
  bg.addColorStop(0, "#0b0c14");
  bg.addColorStop(0.5, "#131629");
  bg.addColorStop(1, "#0b0c14");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 840);

  // Outer & Inner Gold/Lime Borders
  ctx.strokeStyle = "#c4f042";
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, 1128, 768);

  ctx.strokeStyle = "rgba(196, 240, 66, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, 1092, 732);

  // Brand Header
  ctx.fillStyle = "#c4f042";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("QUIZORA ACADEMY", 600, 130);

  // Main Title
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("Certificate of Excellence", 600, 210);

  // Subtitle
  ctx.fillStyle = "#9ca3af";
  ctx.font = "24px sans-serif";
  ctx.fillText("This certifies that", 600, 290);

  // Player Name
  ctx.fillStyle = "#c4f042";
  ctx.font = "bold 64px sans-serif";
  ctx.fillText(params.playerName, 600, 375);

  // Divider line under name
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 405);
  ctx.lineTo(880, 405);
  ctx.stroke();

  // Achievement Description
  ctx.fillStyle = "#e5e7eb";
  ctx.font = "26px sans-serif";
  ctx.fillText("has demonstrated outstanding mastery in", 600, 470);

  ctx.fillStyle = "#22d3ee";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText(`${params.subjectName} (${params.difficulty})`, 600, 530);

  // Score Badge
  ctx.fillStyle = "rgba(196, 240, 66, 0.14)";
  ctx.fillRect(410, 575, 380, 64);
  ctx.strokeStyle = "#c4f042";
  ctx.lineWidth = 2;
  ctx.strokeRect(410, 575, 380, 64);

  ctx.fillStyle = "#c4f042";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(`Score: ${params.score}/${params.total} (${params.pct}%)`, 600, 616);

  // Footer: Date & Signature
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#9ca3af";
  ctx.font = "20px sans-serif";
  ctx.fillText(`Issued on: ${dateStr}`, 110, 725);

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "italic bold 24px serif";
  ctx.fillText("Quizora Verified", 1090, 725);

  // Trigger PNG Download
  const link = document.createElement("a");
  link.download = `Quizora-${params.subjectName.replace(/\s+/g, "-")}-Certificate.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
