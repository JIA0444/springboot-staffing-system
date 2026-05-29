package com.attendance;

import com.attendance.service.AttendanceService;
import com.attendance.service.DeptService;
import com.attendance.service.EmployeeService;
import com.attendance.service.LeaveService;
import com.attendance.vo.AttendanceVO;
import com.attendance.vo.EmployeeVO;
import com.attendance.vo.LeaveVO;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

@SpringBootTest
public class AttendanceSystemTests {

    @Autowired
    private DeptService deptService;

    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private AttendanceService attendanceService;

    @Autowired
    private LeaveService leaveService;


    // 测试1：单表分页查询部门信息
    @Test
    void testPageDept() {
        Page<com.attendance.entity.Dept> page = new Page<>(1, 2);
        IPage<com.attendance.entity.Dept> pageResult = deptService.page(page);

        System.out.println("===== 部门分页查询 =====");
        System.out.println("当前页：" + pageResult.getCurrent());
        System.out.println("每页条数：" + pageResult.getSize());
        System.out.println("总记录数：" + pageResult.getTotal());
        pageResult.getRecords().forEach(System.out::println);
    }


    // 测试2：多表查询1 - 查询员工+所属部门+角色（三表关联）
    @Test
    void testEmpWithDeptAndRole() {
        List<EmployeeVO> empList = employeeService.listEmpWithDeptAndRole();
        System.out.println("===== 员工+部门+角色 关联查询 =====");
        empList.forEach(emp -> {
            System.out.println("员工ID：" + emp.getId());
            System.out.println("姓名：" + emp.getEmpName());
            System.out.println("工号：" + emp.getEmpNo());
            System.out.println("部门名称：" + emp.getDeptName());
            System.out.println("角色名称：" + emp.getRoleName());
            System.out.println("-----------------------");
        });
    }


    // 测试3：多表查询2 - 查询考勤+员工姓名（两表关联）
    @Test
    void testAttendanceWithEmpName() {
        List<AttendanceVO> attendList = attendanceService.listAttendanceWithEmp();
        System.out.println("===== 考勤+员工 关联查询 =====");
        attendList.forEach(attend -> {
            System.out.println("考勤ID：" + attend.getId());
            System.out.println("员工姓名：" + attend.getEmpName());
            System.out.println("打卡时间：" + attend.getClockIn() + " - " + attend.getClockOut());
            System.out.println("考勤状态：" + attend.getAttendStatus());
            System.out.println("-----------------------");
        });
    }


    // 测试4：多表查询3 - 查询请假记录+员工信息（两表关联）
    @Test
    void testLeaveWithEmpInfo() {
        List<LeaveVO> leaveList = leaveService.listLeaveWithEmp();
        System.out.println("===== 请假+员工 关联查询 =====");
        leaveList.forEach(leave -> {
            System.out.println("请假ID：" + leave.getId());
            System.out.println("员工姓名：" + leave.getEmpName());
            System.out.println("请假时间：" + leave.getStartDate() + " 至 " + leave.getEndDate());
            System.out.println("状态：" + leave.getAuditStatus());
            System.out.println("-----------------------");
        });
    }


    // 测试5：多表+分页查询 - 分页展示考勤记录（加分项）
    @Test
    void testPageAttendanceWithEmp() {
        Page<AttendanceVO> page = new Page<>(1, 3);
        IPage<AttendanceVO> pageResult = attendanceService.pageAttendanceWithEmp(page);

        System.out.println("===== 考勤分页查询 =====");
        System.out.println("总记录数：" + pageResult.getTotal());
        pageResult.getRecords().forEach(attend -> {
            System.out.println("考勤ID：" + attend.getId());
            System.out.println("员工姓名：" + attend.getEmpName());
            System.out.println("打卡日期：" + attend.getAttendDate());
            System.out.println("-----------------------");
        });
    }
}