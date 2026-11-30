'use client';

import React, { useState } from 'react';

interface EditModeToolbarProps {
  adminName: string;
  adminUrl: string;
  apiUrl: string;
  csrfToken: string;
}

export const EditModeToolbar: React.FC<EditModeToolbarProps> = ({
  adminName,
  adminUrl,
  apiUrl,
  csrfToken,
}) => {
  const [isEditMode, setIsEditMode] = useState(false);

  const enableInPlaceEditing = (enable: boolean) => {
    document.querySelectorAll('h1, h2, h3, p.lead, [data-editable]').forEach((element) => {
      if (enable) {
        element.setAttribute('contenteditable', 'true');
        (element as HTMLElement).style.outline = '1px dashed #B8965A';
        (element as HTMLElement).style.outlineOffset = '3px';
        (element as HTMLElement).style.cursor = 'text';
      } else {
        element.removeAttribute('contenteditable');
        (element as HTMLElement).style.outline = '';
        (element as HTMLElement).style.outlineOffset = '';
        (element as HTMLElement).style.cursor = '';
      }
    });
  };

  const toggleEditMode = () => {
    const next = !isEditMode;
    setIsEditMode(next);
    enableInPlaceEditing(next);
  };

  const logout = async () => {
    const response = await fetch(`${apiUrl}/admin/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (!response.ok) throw new Error('Không thể đăng xuất quản trị.');
    window.location.reload();
  };

  return (
    <div className="sticky top-0 z-[60] flex min-h-9 items-center justify-end gap-4 border-b border-[#D9B672]/40 bg-[#3F1713] px-4 py-1 text-[13px] text-[#F1E6D0]">
      <span className="mr-auto text-[#D8C6A6]">{adminName}</span>
      <a href={adminUrl} className="text-[#EBCB8B] hover:underline">
        Về trang quản trị
      </a>
      <button type="button" onClick={toggleEditMode} className="text-[#EBCB8B] hover:underline">
        {isEditMode ? 'Tắt chế độ chỉnh sửa' : 'Bật chế độ chỉnh sửa'}
      </button>
      <button type="button" onClick={() => void logout()} className="text-[#EBCB8B] hover:underline">
        Đăng xuất
      </button>
    </div>
  );
};
