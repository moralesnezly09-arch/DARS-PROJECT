const express = require("express");

const {
  toggleBookmark,
  getBookmarks,
  getCollections,
  createCollection,
  addPaperToCollection,
  deleteCollection,
} = require("../controllers/bookmarkController");

const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/collections", protect, getCollections);
router.post("/collections", protect, createCollection);
router.delete("/collections/:collectionId", protect, deleteCollection);

router.post(
  "/collections/:collectionId/papers/:paperId",
  protect,
  addPaperToCollection
);

router.get("/", protect, getBookmarks);
router.post("/:paperId", protect, toggleBookmark);

module.exports = router;