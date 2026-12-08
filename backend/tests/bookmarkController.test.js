const test = require("node:test");
const assert = require("node:assert/strict");
const Paper = require("../models/Paper");
const User = require("../models/User");
const Notification = require("../models/Notification");
const {
  toggleBookmark,
  getBookmarks,
  getCollections,
  createCollection,
} = require("../controllers/bookmarkController");

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("TC-BMK-01: toggleBookmark returns 404 when paper or user does not exist", async (t) => {
  const origPaperFindOne = Paper.findOne;
  const origUserFindById = User.findById;
  t.after(() => {
    Paper.findOne = origPaperFindOne;
    User.findById = origUserFindById;
  });

  Paper.findOne = () => ({ select: async () => null });
  const res1 = createRes();
  await toggleBookmark({ params: { paperId: "p1" }, user: { id: "u1" } }, res1);
  assert.equal(res1.statusCode, 404);

  Paper.findOne = () => ({ select: async () => ({ _id: "p1", title: "Sample" }) });
  User.findById = () => ({ select: async () => null });
  const res2 = createRes();
  await toggleBookmark({ params: { paperId: "p1" }, user: { id: "u1" } }, res2);
  assert.equal(res2.statusCode, 404);
});

test("TC-BMK-02: toggleBookmark adds bookmark and notifies admins for student action", async (t) => {
  const origPaperFindOne = Paper.findOne;
  const origUserFindById = User.findById;
  const origUserFind = User.find;
  const origUserUpdateOne = User.updateOne;
  const origNotifInsertMany = Notification.insertMany;
  t.after(() => {
    Paper.findOne = origPaperFindOne;
    User.findById = origUserFindById;
    User.find = origUserFind;
    User.updateOne = origUserUpdateOne;
    Notification.insertMany = origNotifInsertMany;
  });

  Paper.findOne = () => ({ select: async () => ({ _id: "p1", title: "DARS Study" }) });
  User.findById = () => ({
    select: async () => ({ _id: "u1", name: "Calix", role: "student", bookmarks: [] }),
  });

  let updatedOp = null;
  User.updateOne = async (_q, update) => {
    updatedOp = update;
  };
  User.find = () => ({ select: async () => [{ _id: "adm1" }] });
  let notifsInserted = null;
  Notification.insertMany = async (docs) => {
    notifsInserted = docs;
  };

  const res = createRes();
  await toggleBookmark({ params: { paperId: "p1" }, user: { id: "u1" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.isBookmarked, true);
  assert.equal(updatedOp.$addToSet.bookmarks, "p1");
  assert.equal(notifsInserted.length, 1);
  assert.equal(notifsInserted[0].type, "new_bookmark");
});

test("TC-BMK-03: toggleBookmark pulls existing bookmark and handles errors cleanly", async (t) => {
  const origPaperFindOne = Paper.findOne;
  const origUserFindById = User.findById;
  const origUserUpdateOne = User.updateOne;
  t.after(() => {
    Paper.findOne = origPaperFindOne;
    User.findById = origUserFindById;
    User.updateOne = origUserUpdateOne;
  });

  const fakePaperId = { equals: (id) => id === fakePaperId };
  Paper.findOne = () => ({ select: async () => ({ _id: fakePaperId, title: "Existing" }) });
  User.findById = () => ({
    select: async () => ({ _id: "u1", role: "student", bookmarks: [fakePaperId] }),
  });
  let pulled = null;
  User.updateOne = async (_q, update) => {
    pulled = update;
  };

  const res = createRes();
  await toggleBookmark({ params: { paperId: "p1" }, user: { id: "u1" } }, res);
  assert.equal(res.body.isBookmarked, false);
  assert.equal(pulled.$pull.bookmarks, fakePaperId);

  Paper.findOne = () => {
    throw new Error("CastError");
  };
  const errRes = createRes();
  await toggleBookmark({ params: { paperId: "bad-id" }, user: { id: "u1" } }, errRes);
  assert.equal(errRes.statusCode, 400);
});

test("TC-BMK-04: getBookmarks and getCollections return user lists or 404 when missing", async (t) => {
  const origFindById = User.findById;
  t.after(() => {
    User.findById = origFindById;
  });

  User.findById = () => ({ populate: async () => null });
  const r1 = createRes();
  await getBookmarks({ user: { id: "u1" } }, r1);
  assert.equal(r1.statusCode, 404);

  User.findById = () => ({ populate: async () => ({ bookmarks: [{ _id: "p1" }] }) });
  const r2 = createRes();
  await getBookmarks({ user: { id: "u1" } }, r2);
  assert.equal(r2.body.length, 1);

  User.findById = () => ({
    populate: async () => ({ bookmarkCollections: [{ name: "Thesis Refs", papers: [] }] }),
  });
  const r3 = createRes();
  await getCollections({ user: { id: "u1" } }, r3);
  assert.equal(r3.body[0].name, "Thesis Refs");
});

test("TC-BMK-05: createCollection validates name, prevents duplicates (409), and saves new collection", async (t) => {
  const origFindById = User.findById;
  t.after(() => {
    User.findById = origFindById;
  });

  const emptyRes = createRes();
  await createCollection({ body: { name: "   " }, user: { id: "u1" } }, emptyRes);
  assert.equal(emptyRes.statusCode, 400);

  const longRes = createRes();
  await createCollection({ body: { name: "A".repeat(41) }, user: { id: "u1" } }, longRes);
  assert.equal(longRes.statusCode, 400);

  User.findById = async () => ({
    bookmarkCollections: [{ name: "Capstone", papers: [] }],
  });
  const dupRes = createRes();
  await createCollection({ body: { name: "capstone" }, user: { id: "u1" } }, dupRes);
  assert.equal(dupRes.statusCode, 409);

  const mockUser = {
    bookmarkCollections: [],
    save: async () => {},
  };
  User.findById = async () => mockUser;
  const okRes = createRes();
  await createCollection({ body: { name: "AI Security" }, user: { id: "u1" } }, okRes);
  assert.equal(okRes.statusCode, 201);
  assert.equal(okRes.body.collection.name, "AI Security");
});
