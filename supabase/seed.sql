-- (ไม่บังคับ) ลูกค้าตัวอย่าง 3 ราย สำหรับทดสอบหลังติดตั้ง
insert into clients (code, name, business_type, vat_registered, employee_count, monthly_fee, contact_name, contact_email, fiscal_year_end_month) values
 ('RVP-001','บริษัท ตัวอย่างหนึ่ง จำกัด','ร้านอาหาร',true,5,4500,'คุณหนึ่ง','one@example.com',12),
 ('RVP-002','บริษัท ตัวอย่างสอง จำกัด','บริการ',true,0,3000,'คุณสอง','two@example.com',12),
 ('RVP-003','ห้างหุ้นส่วนจำกัด ตัวอย่างสาม','ค้าปลีก',false,2,2500,'คุณสาม','three@example.com',6);
