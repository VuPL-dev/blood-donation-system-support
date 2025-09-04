import React from "react";

const AccountApprovalModal = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
      <div className="bg-white p-8 rounded shadow-lg max-w-md w-full text-center">
        <h2 className="text-xl font-bold text-red-700 mb-4">Yêu cầu duyệt tài khoản</h2>
        <p className="mb-6">
          Yêu cầu đăng ký tài khoản vai trò <b>"Nhân Viên"</b> và <b>"Quản Lý"</b> cần phải được duyệt bởi Admin.<br />
          Vui lòng chờ thông báo cho yêu cầu của bạn qua Gmail được dùng cho tài khoản đăng ký!
        </p>
        <button
          onClick={onClose}
          className="bg-red-600 text-white px-6 py-2 rounded font-bold hover:bg-red-700 transition"
        >
          Đã hiểu
        </button>
      </div>
    </div>
  );
};

export default AccountApprovalModal; 