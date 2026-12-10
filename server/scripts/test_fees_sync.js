async function testFeesSync() {
  console.log('=== TEST 1: Admin marks 240090116038 as Pending/Unpaid ===');
  const adminSetPending = await fetch('http://localhost:5000/api/admin/fees/240090116038', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: 'Pending',
      paidAmount: 0,
      dueBalance: 46200,
    })
  }).then(r => r.json());
  console.log('Admin set Pending result:', adminSetPending);

  console.log('=== TEST 2: Student checks fee status ===');
  const studentFee1 = await fetch('http://localhost:5000/api/student/fees?enrollment=240090116038').then(r => r.json());
  console.log('Student fee status:', {
    isPaid: studentFee1.isPaid,
    status: studentFee1.status,
    totalDue: studentFee1.totalDue,
    paidAmount: studentFee1.paidAmount,
  });

  if (studentFee1.isPaid) {
    throw new Error('Student fee should NOT be paid after admin marked it pending!');
  }

  console.log('=== TEST 3: Student pays Sem 5 fee ===');
  const payRes = await fetch('http://localhost:5000/api/student/fees/pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      enrollment: '240090116038',
      amount: 46200,
      semester: 5,
      paymentMethod: 'UPI',
      remarks: 'Semester 5 Tuition Fee via UPI'
    })
  }).then(r => r.json());
  console.log('Student pay result:', payRes.success, payRes.message, payRes.transaction?.txId);

  console.log('=== TEST 4: Student checks fee status (Simulate Logout/Login) ===');
  const studentFee2 = await fetch('http://localhost:5000/api/student/fees?enrollment=240090116038').then(r => r.json());
  console.log('Student fee status after payment:', {
    isPaid: studentFee2.isPaid,
    status: studentFee2.status,
    totalDue: studentFee2.totalDue,
    paidAmount: studentFee2.paidAmount,
    transactionsCount: studentFee2.transactions?.length
  });

  if (!studentFee2.isPaid) {
    throw new Error('Student fee should be Paid after payment!');
  }

  console.log('=== TEST 5: Admin checks fees list ===');
  const adminFees = await fetch('http://localhost:5000/api/admin/fees').then(r => r.json());
  const studentRecord = adminFees.fees?.find(f => f.enrollment === '240090116038');
  console.log('Admin fees record for 240090116038:', {
    enrollment: studentRecord?.enrollment,
    name: studentRecord?.name,
    status: studentRecord?.status,
    paid: studentRecord?.paid,
    due: studentRecord?.due
  });

  if (studentRecord?.status !== 'Paid') {
    throw new Error('Admin fees record status should be Paid!');
  }

  console.log('ALL FEE SYNC TESTS PASSED! 🎉');
}

testFeesSync().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
