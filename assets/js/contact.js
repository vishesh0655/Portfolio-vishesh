const form = document.querySelector("#inquiry");
if (form) {
  const button = form.querySelector("button");
  const status = form.querySelector("[role=status]");
  const projects = new Map([["tradex","TradeX"],["eeg","EEG Emotion Recognition"],["buildmate","Buildmate"],["telegram","Telegram AI Chatbot"]]);
  const project = projects.get(new URLSearchParams(location.search).get("project"));
  if (project) form.elements.message.value = "I’d like to discuss " + project + ". ";
  button.disabled = false;
  form.addEventListener("submit", event => {
    event.preventDefault();
    const details = new FormData(form);
    const subject = details.get("kind") + " inquiry from " + details.get("name");
    const body = [
      details.get("message"), "",
      "From: " + details.get("name"),
      "Reply email: " + details.get("email"),
      details.get("organization") && "Organization: " + details.get("organization")
    ].filter(line => line !== null && line !== false).join("\r\n");
    location.href = "mailto:vishesh0655@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    status.textContent = "Send the draft from your email app to complete your inquiry. You can also email vishesh0655@gmail.com directly.";
  });
}
