const clock = document.getElementById('clock');

const tick = () => {
  clock.textContent = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });
};

tick();
setInterval(tick, 10_000);
