(function (window) {
    "use strict";

    const palette = {
        navy: "#172033",
        blue: "#2563eb",
        cyan: "#48e0dc",
        muted: "#687386",
        grid: "#e6eaf0"
    };

    function create(canvas, config) {
        if (!window.Chart) {
            throw new Error("Chart.js is not loaded.");
        }
        if (!canvas) {
            throw new Error("A canvas element is required.");
        }

        const userOptions = config.options || {};
        const options = {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: palette.navy,
                        usePointStyle: true,
                        boxWidth: 8,
                        padding: 18
                    }
                },
                tooltip: {
                    backgroundColor: palette.navy,
                    titleColor: "#ffffff",
                    bodyColor: "#ffffff",
                    padding: 10
                }
            },
            scales: {
                x: {
                    ticks: { color: palette.muted },
                    grid: { display: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: palette.muted },
                    grid: { color: palette.grid }
                }
            }
        };

        return new window.Chart(canvas, {
            ...config,
            options: {
                ...options,
                ...userOptions,
                plugins: {
                    ...options.plugins,
                    ...(userOptions.plugins || {})
                },
                scales: {
                    ...options.scales,
                    ...(userOptions.scales || {})
                }
            }
        });
    }

    window.KozChart = {
        create: create,
        palette: palette
    };
})(window);