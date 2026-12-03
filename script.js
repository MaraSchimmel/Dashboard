var dropdowns = {}
const dropdownKeys = ["generation-state", "emission-states", "emission-types", "emission-fuel-state", "emission-fuel-type"]

window.addEventListener("load", (event) => {
    dropdownKeys.forEach((value) => {
        dropdowns[value] = new Choices(`#${value}`, {
            removeItemButton: true,   // adds an "x" on each selected chip
            searchEnabled: true,
            placeholderValue: 'Select a state',
            searchPlaceholderValue: 'Type to search',
        })
    })
    
    document.getElementById("generation-state").addEventListener("change", generationSet)

    document.getElementById("emission-states").addEventListener("change", emissionTotalsSet)
    document.getElementById("emission-types").addEventListener("change", emissionTotalsSet)

    document.getElementById("emission-fuel-state").addEventListener("change", emissionFuelSet)
    document.getElementById("emission-fuel-type").addEventListener("change", emissionFuelSet)
    setInitial()
})

function setInitial() {
    generationSet()
    emissionTotalsSet()
    emissionFuelSet()
}

function getOptions(id){
    return dropdowns[id].getValue(true)
}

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

function generationGraph(data) {
    d3.select("#generation-chart").selectAll("*").remove()
    const width = 928, height = 500;
    const marginTop = 20, marginRight = 30, marginBottom = 30, marginLeft = 70;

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

function emissionTotalsSet() {
    var optionState = getOptions("emission-states")
    var optionType = getOptions("emission-types")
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
    var optionType = getOptions("emission-fuel-type")
    // Add data reading and graph
    
    document.getElementById("emission-fuel-name").innerHTML = optionState

}