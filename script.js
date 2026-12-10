var dropdowns = {}
const dropdownKeys = ["generation-state", "emission-states", "emission-types", "emission-fuel-state", "emission-fuel-type", "emission-fuel-pollute", "capacity-total-state", "capacity-fuel-state"]
var breakdown = false

window.addEventListener("load", (event) => {
    dropdownKeys.forEach((value) => {
        dropdowns[value] = new Choices(`#${value}`, {
            removeItemButton: true,   // adds an "x" on each selected chip
            searchEnabled: true,
            placeholderValue: 'Select an option',
            searchPlaceholderValue: 'Type to search',
        })
    })
    
    document.getElementById("generation-state").addEventListener("change", generationSet)

    document.getElementById("capacity-total-state").addEventListener("change", capacityTotalsSet)

    document.getElementById("capacity-fuel-state").addEventListener("change", capacityFuelSet)
    document.getElementById("capacity-fuel-breakdown").addEventListener("change", () => {
        breakdown = !breakdown
        capacityFuelSet()
    })

    document.getElementById("emission-states").addEventListener("change", emissionTotalsSet)
    document.getElementById("emission-types").addEventListener("change", emissionTotalsSet)

    document.getElementById("emission-fuel-state").addEventListener("change", emissionFuelSet)
    document.getElementById("emission-fuel-type").addEventListener("change", emissionFuelSet)
    document.getElementById("emission-fuel-pollute").addEventListener("change", emissionFuelSet)
    setInitial()
})

function setInitial() {
    generationSet()
    emissionTotalsSet()
    emissionFuelSet()
    capacityTotalsSet()
    capacityFuelSet()
}

function getOptions(id){
    return dropdowns[id].getValue(true)
}

// Set graphs
function generationSet() {
    var option = getOptions("generation-state")
    d3.csv("Files/generation_by_state.csv", d => ({
        period: +d.period,
        state: d.state,
        total: +d.Total,
        units: d.units
    })).then( (data) => {
        var cleanedData = []
        data.forEach(element => {
            if (element.state == option) {
                cleanedData.push(element)
            }
        });
        generationGraph(cleanedData)
    })
    document.getElementById("generation-state-name").innerHTML = option
}

function capacityTotalsSet() {
    var options = getOptions("capacity-total-state")
    
    d3.csv("Files/gen_capacity_by_state_cleaned.csv", d => ({
        period: +d.period,
        state: d.stateId,
        total: +d.ALL
    })).then( (data) => {
        var cleanedData = data.filter((d) => options.includes(d.state))

        var log = false
        if (options.includes('US') && options.length > 1) {
            log = true
        }
        
        capacityTotalGraph(cleanedData, log)
    })

    var strOptions = ""
    options.forEach((val, index) => {
        if (index != 0) {
            strOptions += ", "
        }
        strOptions += val
    })
    document.getElementById("capacity-total-name").innerHTML = strOptions
}

function capacityFuelSet() {
    var option = getOptions("capacity-fuel-state")
    
    d3.csv("Files/gen_capacity_by_state_percentage.csv", d => ({
        period: +d.period,
        state: d.stateId,
        Battery: +d.BAT,
        Coal: +d.COL,
        Geothermal: +d.GEO,
        "Pumped Storage": +d.HPS,
        Hydroelectric: +d.HYC,
        "Natural Gas": +d.NG,
        "Natural Gas - CC": +d.NGCC,
        "Natural Gas - GT": +d.NGGT,
        "Natural Gas - IC": +d.NGIC,
        "Natural Gas - OTH": +d.NGOTH,
        "Natural Gas - ST": +d.NGST,
        "Nuclear": +d.NUC,
        "Other Biomass": +d.OBM,
        "Other Gas": +d.OOG,
        Other: +d.OT,
        Petroleum: +d.PET,
        "Petroleum - GT": +d.PETGT,
        "Petroleum - IC": +d.PETIC,
        "Petroleum - OTH": +d.PETOTH,
        "Petroleum - ST": +d.PETST,
        Solar: +d.SOL,
        "Solar - PV": +d.SOLPV,
        "Solar - TH": +d.SOLTH,
        Wind: +d.WND,
        Wood: +d.WOO
    })).then( (data) => {
        var cleanedData = data.filter((d) => option == d.state)

        // If it is broken down, remove the totals. If it is not broken down, remove the non-total columns
        var remove = breakdown ? ["Natural Gas", "Petroleum", "Solar"] : ["Natural Gas - CC", "Natural Gas - GT", "Natural Gas - IC", "Natural Gas - OTH", "Natural Gas - ST", "Petroleum - GT", "Petroleum - IC", "Petroleum - OTH", "Petroleum - ST", "Solar - PV", "Solar - TH"]
        cleanedData = cleanedData.map(obj => Object.fromEntries(Object.entries(obj).filter(([key]) => !remove.includes(key))))

        capacityFuelGraph(cleanedData)
    })

    document.getElementById("capacity-fuel-name").innerHTML = option
}

function emissionTotalsSet() {
    var optionState = getOptions("emission-states")
    var optionType = getOptions("emission-types")
    d3.csv("Files/emissions_by_state_cleaned.csv", d => ({
        period: +d.period,
        state:d.stateid,
        pollutant:d.pollutant,
        rate:+d.emissionRate
    })).then( (data) => {
        var cleanedData = []
        data.forEach(element => {
            if (optionState.includes(element.state)  && optionType.includes(element.pollutant)) {
                cleanedData.push(element)
            }
        });
        
        emissionTotalGraph(cleanedData)
    })
    
    // Add data reading and graph
    // Sets the graph title to the relevant state
    var strOptionsState = ""
    optionState.forEach((val, index) => {
        if (index != 0) {
            strOptionsState += ", "
        }
        strOptionsState += val
    })
    document.getElementById("emission-states-name").innerHTML = strOptionsState
}

function emissionFuelSet() {
    var optionState = getOptions("emission-fuel-state")
    var optionPollute = getOptions("emission-fuel-pollute")
    var optionTypes = getOptions("emission-fuel-type")
    d3.csv("Files/emissions_by_state_cleaned.csv", d => ({
        period: +d.period,
        state:d.stateid,
        pollutant:d.pollutant,
        Coal: +d.Coal,
        "Natural Gas": +d.Gas,
        Petroleum: +d.Petroleum,
        Other: +d.Other,
        Total: +d.Total
    })).then( (data) => {
        var cleanedData = []
        data.forEach(element => {
            if (optionState == element.state && optionPollute == element.pollutant) {
                cleanedData.push(element)
            }
        });
        emissionFuelGraph(optionState, cleanedData, optionTypes)
    })
}

function capacityTotalGraph(myData, isLog) {
    const byState = d3.group(myData, d => d.state);
    
    const traces = [];
    for (const [state, rows] of byState) {
        rows.sort((a, b) => a.period - b.period);
        traces.push({
            x: rows.map(d => d.period),
            y: rows.map(d => d.total),
            type: 'scatter',
            mode: 'lines',
            name: state
        });
    }

    if (!traces.length) {
        Plotly.purge('capacity-total-chart');
        return;
    }

    Plotly.newPlot('capacity-total-chart', traces, {
        xaxis: { title: { text: 'Year' }, tickformat: 'd' },
        yaxis: isLog
            ? { title: { text: 'Total (log scale)' }, type: 'log' }
            : { title: { text: 'Total' }, type: 'linear', rangemode: 'tozero' },
        hovermode: 'x unified',
        margin: { t: 60, r: 20, b: 50, l: 70 },
        height: 450
    }, { responsive: true });
}

function capacityFuelGraph(data) {
    const container = 'capacity-fuel-chart';
    if (!data.length) { Plotly.purge(container); return; }

    const rows = [...data].sort((a, b) => a.period - b.period);

    // every column except period and state
    const keys = Object.keys(rows[0])
        .filter(k => k !== 'period' && k !== 'state')
        .filter(k => rows.some(d => d[k] > 0));
    const x = rows.map(d => d.period);

    const traces = keys.map(k => ({
        x,
        y: rows.map(d => d[k]),
        type: 'scatter',
        mode: 'lines+markers',   // a marker at every year
        stackgroup: 'one',
        groupnorm: 'percent',
        name: k,
        marker: { size: 5 },
        line: { width: 1 }
    }));

    Plotly.newPlot(container, traces, {
        xaxis: { title: { text: 'Year' }, dtick: 1, tickformat: 'd' },
        yaxis: { rangemode: 'tozero', range: [0,100], ticksuffix: '%' },
        hovermode: 'x unified',
        legend: { orientation: 'h', x: 0.5, xanchor: 'center', y: -0.2, yanchor: 'top' },
        margin: { t: 40, r: 20, b: 130, l: 70 },
        height: 600
    }, { responsive: true, displaylogo: false });
}

// Create graphs
const palette = d3.schemeTableau10;
const stateColorsEmissions = {};

function stateColor(state) {
    if (!stateColorsEmissions[state]) {
        const used = Object.keys(stateColorsEmissions).length;
        stateColorsEmissions[state] = palette[used % palette.length];
    }
    return stateColorsEmissions[state];
}

function emissionTotalGraph(myData) {
    const pollutants = [...new Set(myData.map(d => d.pollutant))];
    const grouped = d3.group(myData, d => d.pollutant, d => d.state);
    
    const traces = [];
    pollutants.forEach((pollutant, i) => {
        const axisNum = i + 1;                       // 1, 2, 3...
        for (const [state, rows] of grouped.get(pollutant)) {
            rows.sort((a, b) => a.period - b.period);
            traces.push({
                x: rows.map(d => d.period),
                y: rows.map(d => d.rate),
                type: 'scatter',
                mode: 'lines',
                name: state,
                legendgroup: state,                  // same state toggles together across subplots
                showlegend: i === 0,                 // only list each state once
                xaxis: 'x' + (axisNum === 1 ? '' : axisNum),
                yaxis: 'y' + (axisNum === 1 ? '' : axisNum),
                line: { color: stateColor(state) }   // see below
            });
        }
    });

    const layout = {
        grid: { rows: 1, columns: pollutants.length, pattern: 'independent' },
        margin: { t: 60, r: 30, b: 60, l: 70 },
        legend: { orientation: 'h', y: -0.2 },
        hovermode: 'x unified',
        annotations: pollutants.map((p, i) => ({
            text: `<b>${p}</b>`,
            x: (i + 0.5) / pollutants.length,        // centered over each subplot
            y: 1.0,
            xref: 'paper', yref: 'paper',
            xanchor: 'center', yanchor: 'bottom',
            showarrow: false
        }))
    };

    pollutants.forEach((p, i) => {
        const n = i + 1;
        layout['xaxis' + (n === 1 ? '' : n)] = { tickformat: 'd' };
        layout['yaxis' + (n === 1 ? '' : n)] = { rangemode: 'tozero', title: { text: 'Rate' } };
    });

    Plotly.newPlot('emission-states-chart', traces, layout, { responsive: true });   
}

// function capacityFuelGraph(data) {
//     const container = 'capacity-fuel-chart';
//     if (!data.length) { Plotly.purge(container); return; }

//     rows = [...data].sort((a, b) => a.period - b.period);

//     // every column except period and state
//     const keys = Object.keys(rows[0]).filter(k => k !== 'period' && k !== 'state');
//     const x = rows.map(d => d.period);

//     const traces = keys.map(k => ({
//         x,
//         y: rows.map(d => d[k]),
//         type: 'scatter',
//         mode: 'lines+markers',   // a marker at every year
//         stackgroup: 'one',
//         name: k,
//         marker: { size: 5 },
//         line: { width: 1 }
//     }));

//     Plotly.newPlot(container, traces, {
//         xaxis: { title: { text: 'Year' }, dtick: 1, tickformat: 'd' },
//         yaxis: { rangemode: 'tozero' },
//         hovermode: 'x unified',
//         legend: { orientation: 'h', x: 0.5, xanchor: 'center', y: -0.2, yanchor: 'top' },
//         margin: { t: 40, r: 20, b: 90, l: 70 },
//         height: 450
//     }, { responsive: true, displaylogo: false });
// }

function emissionFuelGraph(state, rawData, sources) {
    d3.select("#emission-fuel-chart").selectAll("*").remove()
    
    const keys = sources;   // <- your column names

    const width = 928, height = 500;
    const marginTop = 70, marginRight = 30, marginBottom = 30, marginLeft = 60;

    // Clean the data
    const data = rawData
        .map(d => {
            const row = { period: +d.period };
            keys.forEach(k => row[k] = +d[k]);
            return row;
        })
        .filter(d => Number.isFinite(d.period))
        .sort((a, b) => a.period - b.period);

    // Scales
    const x = d3.scaleLinear(d3.extent(data, d => d.period), [marginLeft, width - marginRight]);
    const y = d3.scaleLinear(
        [0, d3.max(data, d => d3.max(keys, k => d[k]))],   // max across ALL series
        [height - marginBottom, marginTop]
    );
    const color = d3.scaleOrdinal(keys, d3.schemeTableau10);

    const formatValue = v => v.toLocaleString("en", { maximumFractionDigits: 2 });

    const svg = d3.select("#emission-fuel-chart")
        .append("svg")
        .attr("viewBox", [0, 0, width, height])
        .attr("width", width)
        .attr("height", height)
        .attr("style", "max-width: 100%; height: auto; font: 10px sans-serif;")
        .style("-webkit-tap-highlight-color", "transparent")
        .style("overflow", "visible")
        .on("pointerenter pointermove", pointermoved)
        .on("pointerleave", pointerleft)
        .on("touchstart", event => event.preventDefault());

    // Title
    svg.append("text")
        .attr("x", width / 2).attr("y", 24)
        .attr("text-anchor", "middle")
        .attr("font-size", 18).attr("font-weight", "bold")
        .attr("fill", "currentColor")
        .text(`${state} Emissions by Fuel Source (Thousand Metric Tons)`);

    // Axes
    svg.append("g")
        .attr("transform", `translate(0,${height - marginBottom})`)
        .call(d3.axisBottom(x).ticks(width / 80).tickFormat(d3.format("d")).tickSizeOuter(0));

    svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y).ticks(height / 40).tickFormat(d => d3.format(".2~s")(d)))
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll(".tick line").clone()
            .attr("x2", width - marginLeft - marginRight)
            .attr("stroke-opacity", 0.1))
        .call(g => g.append("text")
            .attr("x", -marginLeft + 10).attr("y", marginTop - 12)
            .attr("fill", "currentColor").attr("text-anchor", "start")
            .text("↑ Emissions"));

    // One line per series
    svg.append("g")
        .attr("fill", "none")
        .attr("stroke-width", 1.5)
        .selectAll("path")
        .data(keys)
        .join("path")
        .attr("stroke", k => color(k))
        .attr("d", k => d3.line().x(d => x(d.period)).y(d => y(d[k]))(data));

    // Legend
    const legend = svg.append("g").attr("transform", `translate(${marginLeft},40)`);
    keys.forEach((k, i) => {
        const g = legend.append("g").attr("transform", `translate(${i * 90},0)`);
        g.append("rect").attr("width", 12).attr("height", 12).attr("fill", color(k));
        g.append("text").attr("x", 18).attr("y", 10).attr("fill", "currentColor").text(k);
    });

    // Tooltip: vertical rule, a dot per series, and one box listing all values
    const tooltip = svg.append("g").style("display", "none");
    const rule = tooltip.append("line")
        .attr("y1", marginTop).attr("y2", height - marginBottom)
        .attr("stroke", "#999").attr("stroke-dasharray", "3,3");
    const dots = tooltip.append("g");
    const box = tooltip.append("g");
    const rect = box.append("rect").attr("fill", "white").attr("stroke", "#999");
    const text = box.append("text");

    const bisect = d3.bisector(d => d.period).center;

    function pointermoved(event) {
        const i = bisect(data, x.invert(d3.pointer(event)[0]));
        const d = data[i];
        if (!d) return;

        tooltip.style("display", null).attr("transform", `translate(${x(d.period)},0)`);

        dots.selectAll("circle")
            .data(keys)
            .join("circle")
            .attr("r", 4)
            .attr("fill", k => color(k))
            .attr("cy", k => y(d[k]));

        text.selectAll("tspan")
            .data([{ label: d.period, color: "Black" }, ...keys.map(k => ({ label: `${k}: ${formatValue(d[k])}`, color: color(k) }))])
            .join("tspan")
            .attr("x", 0)
            .attr("dy", (_, j) => j ? "1.2em" : 0)
            .attr("font-weight", (_, j) => j ? null : "bold")
            .attr("fill", t => t.color || "currentColor")
            .text(t => t.label);

        const bb = text.node().getBBox();
        text.attr("transform", `translate(8,${marginTop + 8 - bb.y})`);
        rect.attr("x", 0).attr("y", marginTop)
            .attr("width", bb.width + 16).attr("height", bb.height + 16);

        // flip to the left side near the right edge so it doesn't get clipped
        box.attr("transform", x(d.period) > width / 2 ? `translate(${-bb.width - 28},0)` : "translate(12,0)");
    }

    function pointerleft() {
        tooltip.style("display", "none");
    }

    return svg.node();
}

function generationGraph(data) {
    d3.select("#generation-chart").selectAll("*").remove()
    const width = 928, height = 500;
    const marginTop = 20, marginRight = 30, marginBottom = 30, marginLeft = 80;

    data = [...data].sort((a, b) => a.period - b.period);

    const x = d3.scaleLinear(d3.extent(data, d => d.period), [marginLeft, width - marginRight]);
    const y = d3.scaleLinear([0, d3.max(data, d => d.total)], [height - marginBottom, marginTop]);

    const line = d3.line()
        .x(d => x(d.period))
        .y(d => y(d.total));

    const svg = d3.select("#generation-chart")
        .append("svg")
        .attr("viewBox", [0, 0, width, height])
        .attr("width", width)
        .attr("height", height)
        .attr("style", "max-width: 100%; height: auto; font: 10px sans-serif;")
        .style("-webkit-tap-highlight-color", "transparent")
        .style("overflow", "visible")
        .on("pointerenter pointermove", pointermoved)
        .on("pointerleave", pointerleft)
        .on("touchstart", event => event.preventDefault());

    svg.append("g")
        .attr("transform", `translate(0,${height - marginBottom})`)
        .call(d3.axisBottom(x).ticks(width / 80).tickFormat(d3.format("d")).tickSizeOuter(0));

    svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y).ticks(height / 40))
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll(".tick line").clone()
            .attr("x2", width - marginLeft - marginRight)
            .attr("stroke-opacity", 0.1))
        .call(g => g.append("text")
            .attr("x", -marginLeft)
            .attr("y", 10)
            .attr("fill", "currentColor")
            .attr("text-anchor", "start")
            .text("↑ Total generation"));   // adjust label/units

    svg.append("path")
        .attr("fill", "none")
        .attr("stroke", "steelblue")
        .attr("stroke-width", 1.5)
        .attr("d", line(data));

    const tooltip = svg.append("g");

    const formatValue = v => v.toLocaleString("en");
    const formatYear = d3.format("d");

    const bisect = d3.bisector(d => d.period).center;

    function pointermoved(event) {
        const i = bisect(data, x.invert(d3.pointer(event)[0]));
        tooltip.style("display", null);
        tooltip.attr("transform", `translate(${x(data[i].period)},${y(data[i].total)})`);

        const path = tooltip.selectAll("path")
            .data([,])
            .join("path")
            .attr("fill", "white")
            .attr("stroke", "black");

        const text = tooltip.selectAll("text")
            .data([,])
            .join("text")
            .call(text => text
                .selectAll("tspan")
                .data([formatYear(data[i].period), formatValue(data[i].total)])
                .join("tspan")
                .attr("x", 0)
                .attr("y", (_, i) => `${i * 1.1}em`)
                .attr("font-weight", (_, i) => i ? null : "bold")
                .text(d => d));

        size(text, path);
    }

    function pointerleft() {
        tooltip.style("display", "none");
    }

    function size(text, path) {
        const {x, y, width: w, height: h} = text.node().getBBox();
        text.attr("transform", `translate(${-w / 2},${15 - y})`);
        path.attr("d", `M${-w / 2 - 10},5H-5l5,-5l5,5H${w / 2 + 10}v${h + 20}h-${w + 20}z`);
    }

    return svg.node();
}