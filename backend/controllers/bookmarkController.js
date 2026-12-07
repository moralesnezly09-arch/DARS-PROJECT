
const Paper = require("../models/Paper");
const User = require("../models/User");
const Notification = require("../models/Notification");

const CICS_PROGRAMS = ["BSIT", "BSIS"];

async function notifyAdminsAboutBookmark(student, paper) {
  try {
    const admins = await User.find({
      role: "admin",
    }).select("_id");

    if (!admins.length) return;

    await Notification.insertMany(
      admins.map((admin) => ({
        recipient: admin._id,
        type: "new_bookmark",
        student: student._id,
        paper: paper._id,
        title: "A student bookmarked research",
        message: `${student.name || "A student"} bookmarked "${paper.title}".`,
        link: "/admin/papers",
      }))
    );
  } catch (error) {
    console.error(
      "Bookmark notification failed:",
      error.message
    );
  }
}

/* =========================================
   TOGGLE BOOKMARK
========================================= */

async function toggleBookmark(req, res) {
  try {
    const paper = await Paper.findOne({
      _id: req.params.paperId,
      status: "approved",
      course: {
        $in: CICS_PROGRAMS,
      },
    }).select("_id title");

    if (!paper) {
      return res.status(404).json({
        message: "Paper not found.",
      });
    }

    const user = await User.findById(req.user.id).select(
      "name role bookmarks"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const alreadyBookmarked = user.bookmarks.some((id) =>
      id.equals(paper._id)
    );

    if (alreadyBookmarked) {
      await User.updateOne(
        {
          _id: user._id,
        },
        {
          $pull: {
            bookmarks: paper._id,
            "bookmarkCollections.$[].papers": paper._id,
          },
        }
      );

      return res.json({
        isBookmarked: false,
      });
    }

    await User.updateOne(
      {
        _id: user._id,
      },
      {
        $addToSet: {
          bookmarks: paper._id,
        },
      }
    );

    if (user.role === "student") {
      await notifyAdminsAboutBookmark(user, paper);
    }

    return res.json({
      isBookmarked: true,
    });
  } catch (error) {
    console.error(
      "Bookmark update failed:",
      error.message
    );

    return res.status(400).json({
      message: "Unable to update bookmark.",
    });
  }
}

/* =========================================
   GET USER BOOKMARKS
========================================= */

async function getBookmarks(req, res) {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "bookmarks",
      match: {
        status: "approved",
        course: {
          $in: CICS_PROGRAMS,
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.json(user.bookmarks);
  } catch (error) {
    console.error(
      "Bookmark lookup failed:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to load bookmarks.",
    });
  }
}

/* =========================================
   GET BOOKMARK COLLECTIONS
========================================= */

async function getCollections(req, res) {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "bookmarkCollections.papers",
      match: {
        status: "approved",
        course: {
          $in: CICS_PROGRAMS,
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.json(user.bookmarkCollections || []);
  } catch (error) {
    console.error(
      "Collection lookup failed:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to load bookmark collections.",
    });
  }
}

/* =========================================
   CREATE BOOKMARK COLLECTION
========================================= */

async function createCollection(req, res) {
  try {
    const name = String(req.body.name || "").trim();

    if (!name) {
      return res.status(400).json({
        message: "Please enter a collection name.",
      });
    }

    if (name.length > 40) {
      return res.status(400).json({
        message:
          "Collection name must be 40 characters or less.",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const duplicate = user.bookmarkCollections.some(
      (collection) =>
        collection.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      return res.status(409).json({
        message: "A collection with that name already exists.",
      });
    }

    user.bookmarkCollections.push({
      name,
      papers: [],
    });

    await user.save();

    const created =
      user.bookmarkCollections[
        user.bookmarkCollections.length - 1
      ];

    return res.status(201).json({
      message: "Collection created.",
      collection: created,
    });
  } catch (error) {
    console.error(
      "Collection creation failed:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to create collection.",
    });
  }
}

/* =========================================
   ADD PAPER TO COLLECTION
========================================= */

async function addPaperToCollection(req, res) {
  try {
    const { collectionId, paperId } = req.params;

    const [user, paper] = await Promise.all([
      User.findById(req.user.id),

      Paper.findOne({
        _id: paperId,
        status: "approved",
        course: {
          $in: CICS_PROGRAMS,
        },
      }).select("_id"),
    ]);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (!paper) {
      return res.status(404).json({
        message: "Paper not found.",
      });
    }

    const collection =
      user.bookmarkCollections.id(collectionId);

    if (!collection) {
      return res.status(404).json({
        message: "Collection not found.",
      });
    }

    const isBookmarked = user.bookmarks.some((id) =>
      id.equals(paper._id)
    );

    if (!isBookmarked) {
      return res.status(400).json({
        message:
          "Bookmark this paper before adding it to a collection.",
      });
    }

    const alreadyInCollection = collection.papers.some(
      (id) => id.equals(paper._id)
    );

    if (!alreadyInCollection) {
      collection.papers.push(paper._id);
      await user.save();
    }

    return res.json({
      message: "Paper added to collection.",
    });
  } catch (error) {
    console.error(
      "Adding paper to collection failed:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to update collection.",
    });
  }
}

/* =========================================
   DELETE BOOKMARK COLLECTION
========================================= */

async function deleteCollection(req, res) {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const collection = user.bookmarkCollections.id(
      req.params.collectionId
    );

    if (!collection) {
      return res.status(404).json({
        message: "Collection not found.",
      });
    }

    collection.deleteOne();

    await user.save();

    return res.json({
      message:
        "Collection deleted. Your bookmarks were kept.",
    });
  } catch (error) {
    console.error(
      "Collection deletion failed:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to delete collection.",
    });
  }
}

module.exports = {
  toggleBookmark,
  getBookmarks,
  getCollections,
  createCollection,
  addPaperToCollection,
  deleteCollection,
};