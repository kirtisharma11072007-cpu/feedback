import express from "express";

import {
    createDivision,
    getDivisions,
    getDivisionById,
    updateDivision,
    deleteDivision
} from "../controller/division.controller.js";

const router = express.Router();

router.get('/', getDivisions);

router.post('/', createDivision);


router.get('/:id', getDivisionById);


router.put('/:id', updateDivision);

router.delete('/:id', deleteDivision);


export default router;
