function calculateScore(data) {

    let score = 0;

    // Project Name
    if (data.projectName && data.projectName.length >= 5)
        score += 10;

    // Description
    if (data.description.length >= 300)
        score += 25;
    else if (data.description.length >= 150)
        score += 20;
    else if (data.description.length >= 75)
        score += 15;
    else
        score += 5;

    // Domain
    if (data.domain)
        score += 10;

    // Technologies
    const tech = data.technology
        .split(/,|\s+/)
        .filter(x => x.trim() !== "");

    score += Math.min(20, tech.length * 4);

    // Duration
    if (Number(data.duration) >= 6)
        score += 15;
    else if (Number(data.duration) >= 3)
        score += 10;
    else
        score += 5;

    // Team Size
    if (Number(data.teamSize) >= 4)
        score += 10;
    else if (Number(data.teamSize) >= 2)
        score += 8;
    else
        score += 5;

    // Uploaded File
    if (data.fileUploaded)
        score += 10;

    if (score > 100)
        score = 100;

    return score;
}

module.exports = {
    calculateScore
};