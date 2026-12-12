const createTagRegex = (names) => new RegExp(`<\\/?(?:${names})(?:\\s*=[^>]*)?>|\\[\\/?(?:${names})(?:\\s*=[^\\]]*)?\\]`, 'gi');

const anyTagRegex = createTagRegex('[a-z]+');
const lineBreakTagRegex = createTagRegex('br');
const styleTagRegex = createTagRegex('size|font|color|b|i|u|s');

export default class TextHelper {
    static removeTags(text) {
        return text
            ?.replace(lineBreakTagRegex, ' ')
            .replace(anyTagRegex, '')
            .replace(/\s+/g, ' ')
            .trim() || null;
    }

    static getFirstTextSegment(text) {
        return text
            ?.replace(styleTagRegex, '')
            .split(anyTagRegex)
            .map((segment) => segment.trim())
            .find(Boolean) || null;
    }

    static getAfterLastUnderscore(text) {
        return text?.split('_').pop().trim() || null;
    }
}
