// backend/src/routes/auth.js
import express from "express";
import bcrypt from "bcryptjs";   
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// 회원가입
router.post("/register", async (req, res) => {
  const { email, name, password } = req.body;

  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "이미 존재하는 이메일" });

    const hashed = await bcrypt.hash(password, 10);
    const newUser = await User.create({ email, name, password: hashed });
    res.status(201).json({ message: "회원가입 성공", user: newUser });
  } catch (err) {
    res.status(500).json({ message: "서버 오류" });
  }
});

// 로그인
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "이메일/비밀번호 오류" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "이메일/비밀번호 오류" });

    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    });

    res.json({ message: "로그인 성공", user: { email: user.email, name: user.name } });
  } catch (err) {
    res.status(500).json({ message: "서버 오류" });
  }
});

export default router;
