"use strict"

/**
 * 
 * @param {import("./calendar-api.js").CalendarEvent[]} todaysEvents 
 * @returns {("A"|"B"|"C"|"D"|"E"|"F"|"G"|"H"|"🤷‍♂️"|"😐")} Returns letters A-H (inclusive) when there is a letter day today (as specified in `todaysEvents`), otherwise returns man shrugging emoji (🤷‍♂️). If there are multiple letter days today, it returns neutral face emoji (😐) instead.
 */
export function getLetterDay(todaysEvents) {
    console.log(todaysEvents)

    // Check if letterDay array is not empty
    if (todaysEvents.length > 0 && todaysEvents[0] && todaysEvents[0].summary) {
        let letterDayExtracted
        let sanityCounter = 0
        todaysEvents.forEach(event => {
            if (extractLetterDay(event.summary) !== "🤷‍♂️") {
                sanityCounter++
                letterDayExtracted = extractLetterDay(event.summary)
            }
        })
        if (letterDayExtracted === undefined) {
            letterDayExtracted = "🤷‍♂️"
        } else if (sanityCounter > 1) {
            console.log(`sanityCounter is ${sanityCounter}`)
            // Handle the edge case where multiple letter days are found.
            console.error("Multiple letter days were found for today. This is most probably a bug.")
            letterDayExtracted = "😐"
        }
        sanityCounter = 0
        return letterDayExtracted
    } else {
        // Handle the case where no matching letter day is found
        console.log("No letter day found in today's events.")
        return "🤷‍♂️"  // or some default value or throw an error
    }
}

/**
 * 
 * @param {string} eventName Event name to extract the letter day from.
 * @returns {("A"|"B"|"C"|"D"|"E"|"F"|"G"|"H"|"🤷‍♂️")} Returns letters A-H (inclusive) when there is a letter day (as specified in `eventName`), otherwise returns man shrugging emoji (🤷‍♂️).
 */
export function extractLetterDay(eventName) {
    const eventNameTrimmed = eventName.replace(/\s+/g, "")
    // Hopefully I never have to touch this code ever again.
    // Trimmed event names have all whitespace removed, so the startsWithLetter statements below use strings without spaces
    const exactlyMatchesLetterA = "A"
    const startsWithLetterA = ["A-Assembly", "A(Cycle", "A(EndofMP"]
    const exactlyMatchesLetterB = "B"
    const startsWithLetterB = ["B-Assembly", "B(Cycle", "B(EndofMP"]
    const exactlyMatchesLetterC = "C"
    const startsWithLetterC = ["C-Assembly", "C(Cycle", "C(EndofMP"]
    const exactlyMatchesLetterD = "D"
    const startsWithLetterD = ["D-Assembly", "D(Cycle", "D(EndofMP"]
    const exactlyMatchesLetterE = "E"
    const startsWithLetterE = ["E-Assembly", "E(Cycle", "E(EndofMP"]
    const exactlyMatchesLetterF = "F"
    const startsWithLetterF = ["F-Assembly", "F(Cycle", "F(EndofMP"]
    const exactlyMatchesLetterG = "G"
    const startsWithLetterG = ["G-Assembly", "G(Cycle", "G(EndofMP"]
    const exactlyMatchesLetterH = "H"
    const startsWithLetterH = ["H-Assembly", "H(Cycle", "H(EndofMP"]
    if (exactlyMatchesLetterA === eventNameTrimmed) {
        return "A"
    } else if (startsWithLetterA.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "A"
    } else if (exactlyMatchesLetterB === eventNameTrimmed) {
        return "B"
    } else if (startsWithLetterB.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "B"
    } else if (exactlyMatchesLetterC === eventNameTrimmed) {
        return "C"
    } else if (startsWithLetterC.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "C"
    } else if (exactlyMatchesLetterD === eventNameTrimmed) {
        return "D"
    } else if (startsWithLetterD.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "D"
    } else if (exactlyMatchesLetterE === eventNameTrimmed) {
        return "E"
    } else if (startsWithLetterE.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "E"
    } else if (exactlyMatchesLetterF === eventNameTrimmed) {
        return "F"
    } else if (startsWithLetterF.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "F"
    } else if (exactlyMatchesLetterG === eventNameTrimmed) {
        return "G"
    } else if (startsWithLetterG.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "G"
    } else if (exactlyMatchesLetterH === eventNameTrimmed) {
        return "H"
    } else if (startsWithLetterH.some(substr => eventNameTrimmed.startsWith(substr))) {
        return "H"
    } else {
        // Handle the case where no matching letter day is found
        console.log(`No letter day extracted for description: "${eventName}" using trimmed event name "${eventNameTrimmed}"`)
        return "🤷‍♂️"  // or some default value or throw an error
    }
}