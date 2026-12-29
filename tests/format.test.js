import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatEuroShort } from "../lib/format.js";

describe("números abreviados", () => {
    it("escreve milhares de milhões em pt-PT", () => {
        assert.equal(formatEuroShort(74975715162.75), "75,0 mil M€");
        assert.equal(formatEuroShort(17453675507.51), "17,5 mil M€");
        assert.equal(formatEuroShort(2500000), "2,5 M€");
    });
});
