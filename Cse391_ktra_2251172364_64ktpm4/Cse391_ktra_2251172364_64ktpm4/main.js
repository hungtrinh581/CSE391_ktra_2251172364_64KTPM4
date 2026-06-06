let allBorrows = [];
let editingId = null;
let deleteTargetId = null;

function loadData() {
    const data = localStorage.getItem('borrows');
    if (data) {
        allBorrows = JSON.parse(data);
        renderTable();
        updateStatistics();
    }
}

function saveData() {
    localStorage.setItem('borrows', JSON.stringify(allBorrows));
    renderTable();
    updateStatistics();
}

function openAddForm() {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Thêm phiếu mượn';
    document.getElementById('borrowForm').reset();
    clearErrors();
    document.getElementById('borrowModal').classList.add('show');
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('borrowDate').value = today;
}

function openEditForm(id) {
    editingId = id;
    const borrow = allBorrows.find(b => b.borrowId === id);
    if (borrow) {
        document.getElementById('modalTitle').textContent = 'Chỉnh sửa phiếu mượn';
        document.getElementById('borrowId').value = borrow.borrowId;
        document.getElementById('borrowerName').value = borrow.borrowerName;
        document.getElementById('bookCode').value = borrow.bookCode;
        document.getElementById('bookCategory').value = borrow.bookCategory;
        document.getElementById('borrowDate').value = borrow.borrowDate;
        document.getElementById('returnDeadline').value = borrow.returnDeadline;
        document.getElementById('phone').value = borrow.phone;
        document.getElementById('email').value = borrow.email;
        document.getElementById('status').value = borrow.status;
        document.getElementById('notes').value = borrow.notes;
        
        document.getElementById('borrowId').disabled = true;
        clearErrors();
        document.getElementById('borrowModal').classList.add('show');
    }
}

function closeModal() {
    document.getElementById('borrowModal').classList.remove('show');
    document.getElementById('borrowForm').reset();
    document.getElementById('borrowId').disabled = false;
    editingId = null;
    clearErrors();
}

function closeModalOnBackdrop(event) {
    if (event.target.id === 'borrowModal') {
        closeModal();
    }
}

document.getElementById('borrowModal').addEventListener('click', closeModalOnBackdrop);

const validators = {
    borrowId: (value, isEdit) => {
        if (!value) return 'Mã phiếu mượn không được để trống';
        if (!/^PM-\d{4}$/.test(value)) return 'Mã phiếu phải theo định dạng PM-XXXX';
        if (!isEdit && allBorrows.some(b => b.borrowId === value)) {
            return 'Mã phiếu này đã tồn tại';
        }
        return '';
    },
    borrowerName: (value) => {
        if (!value) return 'Họ tên người mượn không được để trống';
        if (value.length < 2 || value.length > 40) return 'Tên phải từ 2 đến 40 ký tự';
        if (!/^[a-zA-Zàáãạảăằắẳẵặâầấẩẫậèéẹẻẽêềếểễệìíĩỉịòóõọỏôồốổỗộơờớởỡợùúũụủưừứửữựỳýỵỷỹđ\s]+$/i.test(value)) {
            return 'Chỉ chứa chữ cái và khoảng trắng';
        }
        return '';
    },
    bookCode: (value) => {
        if (!value) return 'Mã sách không được để trống';
        if (!/^BK\d{5}$/.test(value)) return 'Mã sách phải theo định dạng BK + 5 chữ số';
        return '';
    },
    bookCategory: (value) => {
        if (!value) return 'Vui lòng chọn thể loại sách';
        return '';
    },
    borrowDate: (value) => {
        if (!value) return 'Ngày mượn không được để trống';
        const date = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (date > today) return 'Ngày mượn không được lớn hơn ngày hiện tại';
        return '';
    },
    returnDeadline: (value, _, formData) => {
        if (!value) return 'Hạn trả không được để trống';
        const returnDate = new Date(value);
        const borrowDate = new Date(formData.borrowDate);
        const daysDiff = Math.floor((returnDate - borrowDate) / (1000 * 60 * 60 * 24));
        
        if (returnDate < borrowDate) return 'Hạn trả phải lớn hơn hoặc bằng ngày mượn';
        if (daysDiff > 30) return 'Hạn trả không được vượt quá 30 ngày';
        return '';
    },
    phone: (value) => {
        if (!value) return 'Số điện thoại không được để trống';
        if (!/^\d{10}$/.test(value)) return 'Số điện thoại phải gồm đúng 10 chữ số';
        if (!/^(03|05|07|08|09)/.test(value)) return 'Phải bắt đầu bằng 03, 05, 07, 08 hoặc 09';
        return '';
    },
    email: (value) => {
        if (!value) return 'Email không được để trống';
        if (!/^[^\s@]+@library\.vn$/.test(value)) {
            return 'Email phải đúng định dạng và kết thúc bằng @library.vn';
        }
        return '';
    },
    status: (value) => {
        if (!value) return 'Vui lòng chọn trạng thái mượn';
        return '';
    },
    notes: (value) => {
        if (value && value.length > 120) return 'Ghi chú không vượt quá 120 ký tự';
        if (value && /<script|<iframe|<img/i.test(value)) {
            return 'Ghi chú không được chứa các thẻ HTML như <script>, <iframe>, <img>';
        }
        return '';
    }
};

function getFormData() {
    return {
        borrowId: document.getElementById('borrowId').value.trim(),
        borrowerName: document.getElementById('borrowerName').value.trim(),
        bookCode: document.getElementById('bookCode').value.trim(),
        bookCategory: document.getElementById('bookCategory').value,
        borrowDate: document.getElementById('borrowDate').value,
        returnDeadline: document.getElementById('returnDeadline').value,
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        status: document.getElementById('status').value,
        notes: document.getElementById('notes').value.trim()
    };
}

function validateForm() {
    const formData = getFormData();
    const errors = {};

    for (const [field, validator] of Object.entries(validators)) {
        const value = formData[field];
        const error = validator(value, editingId, formData);
        if (error) {
            errors[field] = error;
        }
    }

    return errors;
}

function displayErrors(errors) {
    clearErrors();
    for (const [field, message] of Object.entries(errors)) {
        const fieldElement = document.getElementById(field);
        const formGroup = fieldElement.closest('.form-group');
        const errorElement = formGroup.querySelector('.error-message');
        formGroup.classList.add('has-error');
        errorElement.textContent = message;
    }
}

function clearErrors() {
    document.querySelectorAll('.form-group').forEach(group => {
        group.classList.remove('has-error');
        group.querySelector('.error-message').textContent = '';
    });
}

function submitForm(event) {
    event.preventDefault();
    
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
        displayErrors(errors);
        return;
    }

    const formData = getFormData();

    if (editingId) {
        const index = allBorrows.findIndex(b => b.borrowId === editingId);
        if (index !== -1) {
            allBorrows[index] = formData;
            showSuccess('Cập nhật phiếu mượn thành công!');
        }
    } else {
        allBorrows.push(formData);
        showSuccess('Thêm phiếu mượn thành công!');
    }

    saveData();
    closeModal();
}

function renderTable() {
    const tbody = document.getElementById('borrowList');
    
    if (allBorrows.length === 0) {
        tbody.innerHTML = `
            <tr class="empty-state">
                <td colspan="9">
                    <div class="empty-state-icon">📭</div>
                    <p>Chưa có phiếu mượn nào. Hãy thêm phiếu mượn mới!</p>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = allBorrows.map(borrow => `
        <tr>
            <td><strong>${borrow.borrowId}</strong></td>
            <td>${borrow.borrowerName}</td>
            <td>${borrow.bookCode}</td>
            <td>${borrow.bookCategory}</td>
            <td>${formatDate(borrow.borrowDate)}</td>
            <td>${formatDate(borrow.returnDeadline)}</td>
            <td>${borrow.phone}</td>
            <td>
                <span style="padding: 4px 8px; border-radius: 4px; font-size: 0.9em; ${
                    borrow.status === 'Đang mượn' 
                    ? 'background-color: #fff3cd; color: #856404;' 
                    : 'background-color: #d4edda; color: #155724;'
                }">
                    ${borrow.status}
                </span>
            </td>
            <td>
                <div class="actions">
                    <button class="btn-edit" onclick="openEditForm('${borrow.borrowId}')">Sửa</button>
                    <button class="btn-delete" onclick="openDeleteConfirm('${borrow.borrowId}')">Xóa</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
    return new Date(dateString).toLocaleDateString('vi-VN', options);
}

function openDeleteConfirm(id) {
    deleteTargetId = id;
    document.getElementById('confirmDialog').classList.add('show');
}

function cancelDelete() {
    deleteTargetId = null;
    document.getElementById('confirmDialog').classList.remove('show');
}

function confirmDelete() {
    if (deleteTargetId) {
        allBorrows = allBorrows.filter(b => b.borrowId !== deleteTargetId);
        saveData();
        showSuccess('Xóa phiếu mượn thành công!');
        deleteTargetId = null;
    }
    document.getElementById('confirmDialog').classList.remove('show');
}

function updateStatistics() {
    const total = allBorrows.length;
    const active = allBorrows.filter(b => b.status === 'Đang mượn').length;
    const completed = allBorrows.filter(b => b.status === 'Đã trả').length;

    document.getElementById('totalBorrows').textContent = total;
    document.getElementById('activeBorrows').textContent = active;
    document.getElementById('completedBorrows').textContent = completed;
}

function showSuccess(message) {
    const msgElement = document.getElementById('successMessage');
    msgElement.textContent = message;
    msgElement.classList.add('show');
    setTimeout(() => {
        msgElement.classList.remove('show');
    }, 3000);
}

window.addEventListener('load', loadData);

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeModal();
    }
});
