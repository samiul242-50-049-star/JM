import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import * as bootstrap from 'bootstrap';
import Chart from 'chart.js/auto';

declare global {
  interface Window {
    bootstrap: typeof bootstrap;
    Chart: typeof Chart;
  }
}

window.bootstrap = bootstrap;
window.Chart = Chart;
