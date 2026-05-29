package com.attendance.controller;

import com.attendance.common.Result;
import com.attendance.entity.*;
import com.attendance.mapper.*;
import com.attendance.service.*;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletResponse;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/huxijia")
public class AllController {

    private static final Logger log = LoggerFactory.getLogger(AllController.class);

    @Autowired
    private AttendanceService attendanceService;

    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private DeptService deptService;

    @Autowired
    private RoleService roleService;

    @Autowired
    private LeaveService leaveService;

    @Autowired
    private SalaryService salaryService;

    @Autowired
    private AnnouncementService announcementService;

    @Autowired
    private AttendanceMapper attendanceMapper;

    @Autowired
    private LeaveMapper leaveMapper;

    @Autowired
    private SalaryMapper salaryMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // 首页
    @GetMapping("/")
    public Result<String> home() {
        return Result.success("项目启动成功，所有接口可用");
    }

    // ========== 登录接口（基于员工表） ==========
    @PostMapping("/login")
    public Result<?> login(@RequestBody Map<String, Object> request) {
        log.info("登录请求: {}", request);

        try {
            String empNo = request.get("empNo") != null ? request.get("empNo").toString().trim() : "";
            String password = request.get("password") != null ? request.get("password").toString().trim() : "";

            if (empNo.isEmpty() || password.isEmpty()) {
                return Result.fail("工号和密码不能为空");
            }

            // 查询员工
            LambdaQueryWrapper<Employee> wrapper = new LambdaQueryWrapper<>();
            wrapper.eq(Employee::getEmpNo, empNo);
            Employee employee = employeeService.getOne(wrapper);

            if (employee == null) {
                return Result.fail("工号不存在");
            }

            // 验证密码
            if (!password.equals(employee.getPassword())) {
                return Result.fail("密码错误");
            }

            if (employee.getStatus() == 0) {
                return Result.fail("该账号已离职，无法登录");
            }

            // 获取角色名称
            String roleName = "普通员工";
            if (employee.getRoleId() != null) {
                Role role = roleService.getById(employee.getRoleId());
                if (role != null) {
                    roleName = role.getRoleName();
                }
            }

            // 获取部门名称
            String deptName = "";
            if (employee.getDeptId() != null) {
                Dept dept = deptService.getById(employee.getDeptId());
                if (dept != null) {
                    deptName = dept.getDeptName();
                }
            }

            // 构建返回信息
            Map<String, Object> userInfo = new HashMap<>();
            userInfo.put("id", employee.getId());
            userInfo.put("empNo", employee.getEmpNo());
            userInfo.put("empName", employee.getEmpName());
            userInfo.put("roleId", employee.getRoleId());
            userInfo.put("roleName", roleName);
            userInfo.put("deptId", employee.getDeptId());
            userInfo.put("deptName", deptName);

            log.info("登录成功: {}", userInfo);
            return Result.success(userInfo);

        } catch (Exception e) {
            log.error("登录异常", e);
            return Result.fail("登录失败: " + e.getMessage());
        }
    }

    // ========== 注册接口 ==========
    @PostMapping("/employee/register")
    public Result<String> register(@RequestBody Employee employee) {
        log.info("注册请求: {}", employee);

        try {
            if (employee.getEmpNo() == null || employee.getEmpNo().isEmpty()) {
                return Result.fail("工号不能为空");
            }
            if (employee.getEmpName() == null || employee.getEmpName().isEmpty()) {
                return Result.fail("姓名不能为空");
            }
            if (employee.getPassword() == null || employee.getPassword().isEmpty()) {
                return Result.fail("密码不能为空");
            }

            // 检查工号是否已存在
            LambdaQueryWrapper<Employee> checkWrapper = new LambdaQueryWrapper<>();
            checkWrapper.eq(Employee::getEmpNo, employee.getEmpNo());
            Employee existing = employeeService.getOne(checkWrapper);
            if (existing != null) {
                return Result.fail("工号已存在，请使用其他工号");
            }

            // 保存员工信息，设置默认角色为普通员工(role_id=3)
            employee.setStatus(1);
            if (employee.getRoleId() == null) {
                employee.setRoleId(3);
            }
            boolean success = employeeService.save(employee);
            
            if (success) {
                log.info("注册成功: {}", employee.getEmpNo());
                return Result.success("注册成功");
            } else {
                return Result.fail("注册失败");
            }

        } catch (Exception e) {
            log.error("注册异常", e);
            return Result.fail("注册失败: " + e.getMessage());
        }
    }

    // ========== 修改密码接口 ==========
    @PostMapping("/employee/changePassword")
    public Result<String> changePassword(@RequestBody Map<String, Object> request) {
        log.info("修改密码请求: {}", request);

        try {
            Integer empId = request.get("empId") != null ? Integer.parseInt(request.get("empId").toString()) : null;
            String oldPassword = request.get("oldPassword") != null ? request.get("oldPassword").toString().trim() : "";
            String newPassword = request.get("newPassword") != null ? request.get("newPassword").toString().trim() : "";

            if (empId == null) {
                return Result.fail("参数错误");
            }
            if (oldPassword.isEmpty() || newPassword.isEmpty()) {
                return Result.fail("旧密码和新密码不能为空");
            }

            Employee employee = employeeService.getById(empId);
            if (employee == null) {
                return Result.fail("员工不存在");
            }

            // 验证旧密码
            if (!oldPassword.equals(employee.getPassword())) {
                return Result.fail("旧密码错误");
            }

            // 更新密码
            employee.setPassword(newPassword);
            boolean success = employeeService.updateById(employee);
            
            if (success) {
                log.info("密码修改成功: {}", employee.getEmpNo());
                return Result.success("密码修改成功");
            } else {
                return Result.fail("密码修改失败");
            }

        } catch (Exception e) {
            log.error("修改密码异常", e);
            return Result.fail("修改密码失败: " + e.getMessage());
        }
    }

    // ========== 员工管理（带权限） ==========
    @GetMapping("/emp/list")
    public Result<List<Employee>> empList(@RequestParam(required = false) Integer currentUserId,
                                           @RequestParam(required = false) Integer currentRoleId,
                                           @RequestParam(required = false) Integer currentDeptId) {
        log.info("获取员工列表 - 操作用户ID: {}, 角色: {}, 部门: {}", currentUserId, currentRoleId, currentDeptId);

        LambdaQueryWrapper<Employee> wrapper = new LambdaQueryWrapper<>();

        // 普通员工：只能看自己
        if (currentRoleId != null && currentRoleId == 3 && currentUserId != null) {
            wrapper.eq(Employee::getId, currentUserId);
        }
        // 部门经理：只能看自己部门
        else if (currentRoleId != null && currentRoleId == 2 && currentDeptId != null) {
            wrapper.eq(Employee::getDeptId, currentDeptId);
        }
        // 超级管理员：看所有

        List<Employee> list = employeeService.list(wrapper);
        return Result.success(list);
    }

    @GetMapping("/emp/{id}")
    public Result<Employee> getEmpById(@PathVariable Integer id) {
        return Result.success(employeeService.getById(id));
    }

    @PostMapping("/emp/add")
    public Result<String> addEmp(@RequestBody Employee employee,
                                  @RequestParam(required = false) Integer currentRoleId,
                                  @RequestParam(required = false) Integer currentDeptId) {
        log.info("添加员工 - 操作角色: {}, 当前部门: {}, 数据: {}", currentRoleId, currentDeptId, employee);

        // 权限检查
        if (currentRoleId == null) {
            return Result.fail("请先登录");
        }

        // 普通员工不能添加
        if (currentRoleId == 3) {
            return Result.fail("没有权限添加员工");
        }

        // 部门经理只能添加本部门的
        if (currentRoleId == 2) {
            if (employee.getDeptId() == null || !employee.getDeptId().equals(currentDeptId)) {
                return Result.fail("只能添加本部门的员工");
            }
        }

        // 检查工号是否已存在
        LambdaQueryWrapper<Employee> checkWrapper = new LambdaQueryWrapper<>();
        checkWrapper.eq(Employee::getEmpNo, employee.getEmpNo());
        if (employeeService.count(checkWrapper) > 0) {
            return Result.fail("工号已存在，请使用其他工号");
        }

        boolean success = employeeService.save(employee);
        log.info("添加员工结果: {}, 生成的ID: {}", success, employee.getId());
        return success ? Result.success("添加成功") : Result.fail("添加失败");
    }

    @PutMapping("/emp/update")
    public Result<String> updateEmp(@RequestBody Employee employee,
                                     @RequestParam(required = false) Integer currentRoleId,
                                     @RequestParam(required = false) Integer currentDeptId,
                                     @RequestParam(required = false) Integer currentUserId) {
        log.info("更新员工 - 操作角色: {}, 当前部门: {}, 数据: {}", currentRoleId, currentDeptId, employee);

        if (currentRoleId == null) {
            return Result.fail("请先登录");
        }

        // 权限检查
        if (currentRoleId == 3) {
            // 普通员工只能改自己的信息
            if (!employee.getId().equals(currentUserId)) {
                return Result.fail("只能修改自己的信息");
            }
        } else if (currentRoleId == 2) {
            // 部门经理只能改本部门的
            Employee targetEmp = employeeService.getById(employee.getId());
            if (targetEmp == null || !targetEmp.getDeptId().equals(currentDeptId)) {
                return Result.fail("只能修改本部门的员工");
            }
        }

        // 检查工号是否与其他员工重复
        if (employee.getEmpNo() != null) {
            LambdaQueryWrapper<Employee> checkWrapper = new LambdaQueryWrapper<>();
            checkWrapper.eq(Employee::getEmpNo, employee.getEmpNo());
            checkWrapper.ne(Employee::getId, employee.getId()); // 排除当前员工
            if (employeeService.count(checkWrapper) > 0) {
                return Result.fail("工号已被其他员工使用");
            }
        }

        boolean success = employeeService.updateById(employee);
        log.info("更新员工结果: {}", success);
        return success ? Result.success("更新成功") : Result.fail("更新失败");
    }

    @DeleteMapping("/emp/delete/{id}")
    public Result<String> deleteEmp(@PathVariable Integer id,
                                     @RequestParam(required = false) Integer currentRoleId) {
        log.info("删除员工 - ID: {}, 操作角色: {}", id, currentRoleId);

        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以删除员工");
        }

        // 级联删除：先删除该员工的考勤、请假、工资记录
        LambdaQueryWrapper<Attendance> attWrapper = new LambdaQueryWrapper<>();
        attWrapper.eq(Attendance::getEmpId, id);
        attendanceMapper.delete(attWrapper);

        LambdaQueryWrapper<Leave> leaveWrapper = new LambdaQueryWrapper<>();
        leaveWrapper.eq(Leave::getEmpId, id);
        leaveMapper.delete(leaveWrapper);

        LambdaQueryWrapper<Salary> salaryWrapper = new LambdaQueryWrapper<>();
        salaryWrapper.eq(Salary::getEmpId, id);
        salaryMapper.delete(salaryWrapper);

        boolean success = employeeService.removeById(id);
        log.info("删除员工结果: {}", success);
        return success ? Result.success("删除成功") : Result.fail("删除失败");
    }

    // ========== 部门管理（只有超级管理员） ==========
    @GetMapping("/dept/list")
    public Result<List<Dept>> deptList() {
        return Result.success(deptService.list());
    }

    @PostMapping("/dept/add")
    public Result<String> addDept(@RequestBody Dept dept,
                                   @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以添加部门");
        }

        boolean success = deptService.save(dept);
        log.info("添加部门结果: {}, 生成的ID: {}", success, dept.getId());
        return success ? Result.success("添加成功") : Result.fail("添加失败");
    }

    @PutMapping("/dept/update")
    public Result<String> updateDept(@RequestBody Dept dept,
                                      @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以修改部门");
        }

        boolean success = deptService.updateById(dept);
        log.info("更新部门结果: {}", success);
        return success ? Result.success("更新成功") : Result.fail("更新失败");
    }

    @DeleteMapping("/dept/delete/{id}")
    public Result<String> deleteDept(@PathVariable Integer id,
                                      @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以删除部门");
        }

        boolean success = deptService.removeById(id);
        log.info("删除部门结果: {}", success);
        return success ? Result.success("删除成功") : Result.fail("删除失败");
    }

    // ========== 角色管理（只有超级管理员） ==========
    @GetMapping("/role/list")
    public Result<List<Role>> roleList() {
        return Result.success(roleService.list());
    }

    @PostMapping("/role/add")
    public Result<String> addRole(@RequestBody Role role,
                                   @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以添加角色");
        }

        boolean success = roleService.save(role);
        log.info("添加角色结果: {}, 生成的ID: {}", success, role.getId());
        return success ? Result.success("添加成功") : Result.fail("添加失败");
    }

    @PutMapping("/role/update")
    public Result<String> updateRole(@RequestBody Role role,
                                      @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以修改角色");
        }

        boolean success = roleService.updateById(role);
        log.info("更新角色结果: {}", success);
        return success ? Result.success("更新成功") : Result.fail("更新失败");
    }

    @DeleteMapping("/role/delete/{id}")
    public Result<String> deleteRole(@PathVariable Integer id,
                                      @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以删除角色");
        }

        boolean success = roleService.removeById(id);
        log.info("删除角色结果: {}", success);
        return success ? Result.success("删除成功") : Result.fail("删除失败");
    }

    /**
     * 获取指定部门的所有员工ID
     */
    private List<Integer> getDeptEmpIds(Integer deptId) {
        LambdaQueryWrapper<Employee> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Employee::getDeptId, deptId);
        List<Employee> emps = employeeService.list(wrapper);
        return emps.stream().map(Employee::getId).collect(java.util.stream.Collectors.toList());
    }

    // ========== 考勤管理（带权限） ==========
    @GetMapping("/att/list")
    public Result<List<Attendance>> attList(@RequestParam(required = false) Integer currentUserId,
                                             @RequestParam(required = false) Integer currentRoleId,
                                             @RequestParam(required = false) Integer currentDeptId) {
        log.info("获取考勤列表 - 用户ID: {}, 角色: {}, 部门: {}", currentUserId, currentRoleId, currentDeptId);

        LambdaQueryWrapper<Attendance> wrapper = new LambdaQueryWrapper<>();

        // 普通员工：只能看自己的考勤
        if (currentRoleId != null && currentRoleId == 3 && currentUserId != null) {
            wrapper.eq(Attendance::getEmpId, currentUserId);
        }
        // 部门经理：看本部门所有员工的考勤
        else if (currentRoleId != null && currentRoleId == 2 && currentDeptId != null) {
            // 需要查询本部门的员工ID，然后过滤考勤
            List<Integer> deptEmpIds = getDeptEmpIds(currentDeptId);
            if (!deptEmpIds.isEmpty()) {
                wrapper.in(Attendance::getEmpId, deptEmpIds);
            } else {
                // 没有本部门员工，返回空列表
                return Result.success(java.util.Collections.emptyList());
            }
        }
        // 超级管理员：看所有，不需要过滤

        List<Attendance> list = attendanceService.list(wrapper);
        log.info("返回考勤记录数量: {}", list.size());
        return Result.success(list);
    }

    @PostMapping("/att/add")
    public Result<String> addAtt(@RequestBody Attendance attendance,
                                  @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("没有权限添加考勤");
        }

        boolean success = attendanceService.save(attendance);
        log.info("添加考勤结果: {}, 生成的ID: {}", success, attendance.getId());
        return success ? Result.success("添加成功") : Result.fail("添加失败");
    }

    @PutMapping("/att/update")
    public Result<String> updateAtt(@RequestBody Attendance attendance,
                                     @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("没有权限修改考勤");
        }

        boolean success = attendanceService.updateById(attendance);
        log.info("更新考勤结果: {}", success);
        return success ? Result.success("更新成功") : Result.fail("更新失败");
    }

    @DeleteMapping("/att/delete/{id}")
    public Result<String> deleteAtt(@PathVariable Integer id,
                                     @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以删除考勤");
        }

        boolean success = attendanceService.removeById(id);
        log.info("删除考勤结果: {}", success);
        return success ? Result.success("删除成功") : Result.fail("删除失败");
    }

    // ========== 请假管理（带权限） ==========
    @GetMapping("/leave/list")
    public Result<List<Leave>> leaveList(@RequestParam(required = false) Integer currentUserId,
                                          @RequestParam(required = false) Integer currentRoleId,
                                          @RequestParam(required = false) Integer currentDeptId) {
        log.info("获取请假列表 - 用户ID: {}, 角色: {}, 部门: {}", currentUserId, currentRoleId, currentDeptId);

        LambdaQueryWrapper<Leave> wrapper = new LambdaQueryWrapper<>();

        // 普通员工：只能看自己的请假
        if (currentRoleId != null && currentRoleId == 3 && currentUserId != null) {
            wrapper.eq(Leave::getEmpId, currentUserId);
        }
        // 部门经理：看本部门所有员工的请假
        else if (currentRoleId != null && currentRoleId == 2 && currentDeptId != null) {
            List<Integer> deptEmpIds = getDeptEmpIds(currentDeptId);
            if (!deptEmpIds.isEmpty()) {
                wrapper.in(Leave::getEmpId, deptEmpIds);
            } else {
                return Result.success(java.util.Collections.emptyList());
            }
        }
        // 超级管理员：看所有，不需要过滤

        List<Leave> list = leaveService.list(wrapper);
        log.info("返回请假记录数量: {}", list.size());
        return Result.success(list);
    }

    @PostMapping("/leave/add")
    public Result<String> addLeave(@RequestBody Leave leave,
                                    @RequestParam(required = false) Integer currentRoleId,
                                    @RequestParam(required = false) Integer currentUserId) {
        // 所有人都可以申请请假，但是普通员工只能申请自己的
        if (currentRoleId == null) {
            return Result.fail("请先登录");
        }

        if (currentRoleId == 3) {
            leave.setEmpId(currentUserId);
            leave.setAuditStatus(0); // 强制设为待审核，忽略前端值
        }

        boolean success = leaveService.save(leave);
        log.info("添加请假结果: {}, 生成的ID: {}", success, leave.getId());
        return success ? Result.success("申请成功") : Result.fail("申请失败");
    }

    @PutMapping("/leave/update")
    public Result<String> updateLeave(@RequestBody Leave leave,
                                       @RequestParam(required = false) Integer currentRoleId,
                                       @RequestParam(required = false) Integer currentDeptId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("没有权限修改请假");
        }

        boolean success = leaveService.updateById(leave);
        log.info("更新请假结果: {}", success);
        return success ? Result.success("更新成功") : Result.fail("更新失败");
    }

    @DeleteMapping("/leave/delete/{id}")
    public Result<String> deleteLeave(@PathVariable Integer id,
                                       @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以删除请假");
        }

        boolean success = leaveService.removeById(id);
        log.info("删除请假结果: {}", success);
        return success ? Result.success("删除成功") : Result.fail("删除失败");
    }

    // ========== 考勤导出功能 ==========
    @GetMapping("/att/export")
    public void exportAttendance(@RequestParam(required = false) Integer currentUserId,
                                  @RequestParam(required = false) Integer currentRoleId,
                                  @RequestParam(required = false) Integer currentDeptId,
                                  HttpServletResponse response) {
        log.info("导出考勤 - 用户ID: {}, 角色: {}, 部门: {}", currentUserId, currentRoleId, currentDeptId);

        try {
            // 获取考勤数据
            LambdaQueryWrapper<Attendance> wrapper = new LambdaQueryWrapper<>();

            if (currentRoleId != null && currentRoleId == 3 && currentUserId != null) {
                wrapper.eq(Attendance::getEmpId, currentUserId);
            } else if (currentRoleId != null && currentRoleId == 2 && currentDeptId != null) {
                List<Integer> deptEmpIds = getDeptEmpIds(currentDeptId);
                if (!deptEmpIds.isEmpty()) {
                    wrapper.in(Attendance::getEmpId, deptEmpIds);
                }
            }

            List<Attendance> list = attendanceService.list(wrapper);

            // 设置响应头
            response.setContentType("text/csv;charset=UTF-8");
            response.setHeader("Content-Disposition", "attachment; filename=attendance.csv");

            // 写入BOM防止中文乱码
            response.getOutputStream().write(new byte[]{(byte)0xEF, (byte)0xBB, (byte)0xBF});

            StringBuilder csv = new StringBuilder();
            csv.append("工号,姓名,签到时间,签退时间,考勤日期,状态,备注\n");

            for (Attendance att : list) {
                Employee emp = employeeService.getById(att.getEmpId());
                String empNo = emp != null ? emp.getEmpNo() : "-";
                String empName = emp != null ? emp.getEmpName() : "-";
                String status = att.getAttendStatus() == 0 ? "正常" : "异常";

                csv.append(empNo).append(",");
                csv.append(empName).append(",");
                csv.append(att.getClockIn() != null ? att.getClockIn() : "-").append(",");
                csv.append(att.getClockOut() != null ? att.getClockOut() : "-").append(",");
                csv.append(att.getAttendDate() != null ? att.getAttendDate() : "-").append(",");
                csv.append(status).append(",");
                csv.append(att.getRemark() != null ? att.getRemark() : "-").append("\n");
            }

            response.getWriter().write(csv.toString());
            response.getWriter().flush();

        } catch (Exception e) {
            log.error("导出考勤失败", e);
        }
    }

    // ========== 工资管理（带权限） ==========
    @GetMapping("/salary/list")
    public Result<List<Salary>> salaryList(@RequestParam(required = false) Integer currentUserId,
                                            @RequestParam(required = false) Integer currentRoleId,
                                            @RequestParam(required = false) Integer currentDeptId) {
        log.info("获取工资列表 - 用户ID: {}, 角色: {}, 部门: {}", currentUserId, currentRoleId, currentDeptId);

        LambdaQueryWrapper<Salary> wrapper = new LambdaQueryWrapper<>();

        if (currentRoleId != null && currentRoleId == 3 && currentUserId != null) {
            wrapper.eq(Salary::getEmpId, currentUserId);
        } else if (currentRoleId != null && currentRoleId == 2 && currentDeptId != null) {
            List<Integer> deptEmpIds = getDeptEmpIds(currentDeptId);
            if (!deptEmpIds.isEmpty()) {
                wrapper.in(Salary::getEmpId, deptEmpIds);
            } else {
                return Result.success(java.util.Collections.emptyList());
            }
        }

        List<Salary> list = salaryService.list(wrapper);
        return Result.success(list);
    }

    @PostMapping("/salary/add")
    public Result<String> addSalary(@RequestBody Salary salary,
                                     @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("没有权限添加工资");
        }

        boolean success = salaryService.save(salary);
        log.info("添加工资结果: {}, 生成的ID: {}", success, salary.getId());
        return success ? Result.success("添加成功") : Result.fail("添加失败");
    }

    @PutMapping("/salary/update")
    public Result<String> updateSalary(@RequestBody Salary salary,
                                        @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("没有权限修改工资");
        }

        boolean success = salaryService.updateById(salary);
        log.info("更新工资结果: {}", success);
        return success ? Result.success("更新成功") : Result.fail("更新失败");
    }

    @DeleteMapping("/salary/delete/{id}")
    public Result<String> deleteSalary(@PathVariable Integer id,
                                        @RequestParam(required = false) Integer currentRoleId) {
        if (currentRoleId == null || currentRoleId != 1) {
            return Result.fail("只有超级管理员可以删除工资");
        }

        boolean success = salaryService.removeById(id);
        log.info("删除工资结果: {}", success);
        return success ? Result.success("删除成功") : Result.fail("删除失败");
    }

    // ========== 公告管理（带权限） ==========
    @GetMapping("/announcement/list")
    public Result<List<Announcement>> announcementList(@RequestParam(required = false) Integer currentUserId,
                                                        @RequestParam(required = false) Integer currentRoleId,
                                                        @RequestParam(required = false) Integer currentDeptId) {
        log.info("获取公告列表 - 用户ID: {}, 角色: {}, 部门: {}", currentUserId, currentRoleId, currentDeptId);

        LambdaQueryWrapper<Announcement> wrapper = new LambdaQueryWrapper<>();
        // 只看全公司公告和自己部门的公告
        wrapper.and(w -> w.isNull(Announcement::getDeptId).or(w2 -> {
            if (currentDeptId != null) {
                w2.eq(Announcement::getDeptId, currentDeptId);
            } else {
                w2.isNull(Announcement::getDeptId);
            }
        }));
        wrapper.orderByDesc(Announcement::getIsTop).orderByDesc(Announcement::getPublishTime);
        return Result.success(announcementService.list(wrapper));
    }

    @PostMapping("/announcement/add")
    public Result<String> addAnnouncement(@RequestBody Announcement announcement,
                                          @RequestParam(required = false) Integer currentUserId,
                                          @RequestParam(required = false) Integer currentRoleId,
                                          @RequestParam(required = false) Integer currentDeptId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("只有管理员可以发布公告");
        }

        // 部门经理只能发布自己部门的公告
        if (currentRoleId == 2 && currentDeptId != null) {
            announcement.setDeptId(currentDeptId);
        }

        announcement.setPublisherId(currentUserId);
        boolean success = announcementService.save(announcement);
        log.info("添加公告结果: {}, 生成的ID: {}", success, announcement.getId());
        return success ? Result.success("发布成功") : Result.fail("发布失败");
    }

    @PutMapping("/announcement/update")
    public Result<String> updateAnnouncement(@RequestBody Announcement announcement,
                                             @RequestParam(required = false) Integer currentUserId,
                                             @RequestParam(required = false) Integer currentRoleId,
                                             @RequestParam(required = false) Integer currentDeptId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("只有管理员可以修改公告");
        }

        // 部门经理只能修改自己部门的公告
        if (currentRoleId == 2) {
            Announcement existing = announcementService.getById(announcement.getId());
            if (existing == null || !currentDeptId.equals(existing.getDeptId())) {
                return Result.fail("只能修改自己部门的公告");
            }
            announcement.setDeptId(currentDeptId);
        }

        boolean success = announcementService.updateById(announcement);
        log.info("更新公告结果: {}", success);
        return success ? Result.success("更新成功") : Result.fail("更新失败");
    }

    @DeleteMapping("/announcement/delete/{id}")
    public Result<String> deleteAnnouncement(@PathVariable Integer id,
                                              @RequestParam(required = false) Integer currentRoleId,
                                              @RequestParam(required = false) Integer currentDeptId) {
        if (currentRoleId == null || currentRoleId == 3) {
            return Result.fail("没有删除权限");
        }

        // 超级管理员可以删除所有，部门经理只能删除自己部门的
        if (currentRoleId == 2) {
            Announcement existing = announcementService.getById(id);
            if (existing == null || !currentDeptId.equals(existing.getDeptId())) {
                return Result.fail("只能删除自己部门的公告");
            }
        }

        boolean success = announcementService.removeById(id);
        log.info("删除公告结果: {}", success);
        return success ? Result.success("删除成功") : Result.fail("删除失败");
    }

    // ========== 数据库初始化接口 ==========
    @GetMapping("/init-db")
    public Result<String> initDatabase() {
        log.info("开始初始化数据库...");
        try {
            // 禁用外键检查
            jdbcTemplate.execute("SET FOREIGN_KEY_CHECKS = 0");

            // 删除所有表
            jdbcTemplate.execute("DROP TABLE IF EXISTS `salary`");
            jdbcTemplate.execute("DROP TABLE IF EXISTS `announcement`");
            jdbcTemplate.execute("DROP TABLE IF EXISTS `leave`");
            jdbcTemplate.execute("DROP TABLE IF EXISTS `attendance`");
            jdbcTemplate.execute("DROP TABLE IF EXISTS `employee`");
            jdbcTemplate.execute("DROP TABLE IF EXISTS `role`");
            jdbcTemplate.execute("DROP TABLE IF EXISTS `dept`");

            // 创建部门表
            jdbcTemplate.execute("CREATE TABLE `dept` (" +
                    "`id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY," +
                    "`dept_name` VARCHAR(100) NOT NULL COMMENT '部门名称'," +
                    "`dept_desc` VARCHAR(500) DEFAULT NULL COMMENT '部门描述'," +
                    "`create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='部门表'");

            // 创建角色表
            jdbcTemplate.execute("CREATE TABLE `role` (" +
                    "`id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY," +
                    "`role_name` VARCHAR(50) NOT NULL COMMENT '角色名称'," +
                    "`role_code` VARCHAR(50) DEFAULT NULL COMMENT '角色代码'," +
                    "`create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色表'");

            // 创建员工表
            jdbcTemplate.execute("CREATE TABLE `employee` (" +
                    "`id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY," +
                    "`emp_no` VARCHAR(50) NOT NULL COMMENT '工号'," +
                    "`emp_name` VARCHAR(100) NOT NULL COMMENT '姓名'," +
                    "`gender` TINYINT DEFAULT 1 COMMENT '性别(1男 0女)'," +
                    "`phone` VARCHAR(20) DEFAULT NULL COMMENT '电话'," +
                    "`dept_id` INT DEFAULT NULL COMMENT '部门ID'," +
                    "`role_id` INT DEFAULT NULL COMMENT '角色ID'," +
                    "`password` VARCHAR(100) DEFAULT '123456' COMMENT '登录密码'," +
                    "`entry_date` DATE DEFAULT NULL COMMENT '入职日期'," +
                    "`status` TINYINT DEFAULT 1 COMMENT '状态(1在职 0离职)'," +
                    "`create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'," +
                    "UNIQUE KEY uk_emp_no (`emp_no`)," +
                    "INDEX idx_dept_id (`dept_id`)," +
                    "INDEX idx_role_id (`role_id`)" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='员工表'");

            // 创建考勤表
            jdbcTemplate.execute("CREATE TABLE `attendance` (" +
                    "`id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY," +
                    "`emp_id` INT NOT NULL COMMENT '员工ID'," +
                    "`clock_in` TIME DEFAULT NULL COMMENT '签到时间'," +
                    "`clock_out` TIME DEFAULT NULL COMMENT '签退时间'," +
                    "`attend_date` DATE NOT NULL COMMENT '考勤日期'," +
                    "`attend_status` TINYINT DEFAULT 0 COMMENT '考勤状态(0正常 1异常)'," +
                    "`remark` VARCHAR(500) DEFAULT NULL COMMENT '备注'," +
                    "INDEX idx_emp_id (`emp_id`)," +
                    "INDEX idx_attend_date (`attend_date`)" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='考勤表'");

            // 创建请假表
            jdbcTemplate.execute("CREATE TABLE `leave` (" +
                    "`id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY," +
                    "`emp_id` INT NOT NULL COMMENT '员工ID'," +
                    "`leave_type` TINYINT DEFAULT 1 COMMENT '请假类型'," +
                    "`start_date` DATE NOT NULL COMMENT '开始日期'," +
                    "`end_date` DATE NOT NULL COMMENT '结束日期'," +
                    "`leave_days` DECIMAL(4,1) DEFAULT 0.0 COMMENT '请假天数'," +
                    "`reason` VARCHAR(500) DEFAULT NULL COMMENT '请假原因'," +
                    "`audit_status` TINYINT DEFAULT 0 COMMENT '审核状态(0待审核 1通过 2拒绝)'," +
                    "INDEX idx_emp_id (`emp_id`)" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='请假表'");

            // 创建工资表
            jdbcTemplate.execute("CREATE TABLE `salary` (" +
                    "`id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY," +
                    "`emp_id` INT NOT NULL COMMENT '员工ID'," +
                    "`year_month` VARCHAR(7) NOT NULL COMMENT '年月(YYYY-MM)'," +
                    "`base_salary` DECIMAL(10,2) DEFAULT 0.00 COMMENT '基本工资'," +
                    "`bonus` DECIMAL(10,2) DEFAULT 0.00 COMMENT '奖金'," +
                    "`deduction` DECIMAL(10,2) DEFAULT 0.00 COMMENT '扣款'," +
                    "`total_salary` DECIMAL(10,2) DEFAULT 0.00 COMMENT '实发工资'," +
                    "`remark` VARCHAR(500) DEFAULT NULL COMMENT '备注'," +
                    "INDEX idx_emp_id (`emp_id`)," +
                    "INDEX idx_year_month (`year_month`)" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='工资表'");

            // 创建通告表
            jdbcTemplate.execute("CREATE TABLE `announcement` (" +
                    "`id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY," +
                    "`title` VARCHAR(200) NOT NULL COMMENT '标题'," +
                    "`content` TEXT NOT NULL COMMENT '内容'," +
                    "`publisher_id` INT NOT NULL COMMENT '发布人ID'," +
                    "`publish_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间'," +
                    "`priority` TINYINT DEFAULT 1 COMMENT '优先级(1普通 2重要 3紧急)'," +
                    "`is_top` TINYINT DEFAULT 0 COMMENT '是否置顶(0否 1是)'," +
                    "`dept_id` INT DEFAULT NULL COMMENT '部门ID(空表示全公司)'," +
                    "INDEX idx_publisher_id (`publisher_id`)," +
                    "INDEX idx_dept_id (`dept_id`)" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='通告表'");

            // 启用外键检查
            jdbcTemplate.execute("SET FOREIGN_KEY_CHECKS = 1");

            // 插入部门数据
            jdbcTemplate.update("INSERT INTO `dept` (`id`, `dept_name`, `dept_desc`) VALUES " +
                    "(1, '技术部', '负责产品开发和技术维护')," +
                    "(2, '人事部', '负责人力资源管理')," +
                    "(3, '市场部', '负责市场推广和销售')," +
                    "(4, '财务部', '负责财务管理')");

            // 插入角色数据
            jdbcTemplate.update("INSERT INTO `role` (`id`, `role_name`, `role_code`) VALUES " +
                    "(1, '超级管理员', 'ADMIN')," +
                    "(2, '部门经理', 'MANAGER')," +
                    "(3, '普通员工', 'EMPLOYEE')");

            // 插入员工数据
            jdbcTemplate.update("INSERT INTO `employee` (`id`, `emp_no`, `emp_name`, `gender`, `phone`, `dept_id`, `role_id`, `password`, `entry_date`, `status`) VALUES " +
                    "(1, 'admin', '超级管理员', 1, '13800138000', NULL, 1, 'admin123', '2024-01-01', 1)," +
                    "(2, 'tech_manager', '技术部经理', 1, '13800138001', 1, 2, '123456', '2024-02-01', 1)," +
                    "(3, 'hr_manager', '人事经理', 0, '13800138002', 2, 2, '123456', '2024-02-01', 1)," +
                    "(4, 'market_manager', '市场部经理', 1, '13800138003', 3, 2, '123456', '2024-02-01', 1)," +
                    "(5, 'finance_manager', '财务经理', 0, '13800138004', 4, 2, '123456', '2024-02-01', 1)," +
                    "(6, 'emp001', '张三', 1, '13800138005', 1, 3, '123456', '2024-03-01', 1)," +
                    "(7, 'emp002', '李四', 0, '13800138006', 1, 3, '123456', '2024-03-01', 1)," +
                    "(8, 'emp003', '王五', 1, '13800138007', 2, 3, '123456', '2024-04-01', 1)," +
                    "(9, 'emp004', '赵六', 0, '13800138008', 2, 3, '123456', '2024-04-01', 1)," +
                    "(10, 'emp005', '钱七', 1, '13800138009', 3, 3, '123456', '2024-05-01', 1)," +
                    "(11, 'emp006', '孙八', 0, '13800138010', 3, 3, '123456', '2024-05-01', 1)," +
                    "(12, 'emp007', '周九', 1, '13800138011', 4, 3, '123456', '2024-06-01', 1)," +
                    "(13, 'emp008', '吴十', 0, '13800138012', 4, 3, '123456', '2024-06-01', 1)");

            // 插入考勤数据
            jdbcTemplate.update("INSERT INTO `attendance` (`emp_id`, `clock_in`, `clock_out`, `attend_date`, `attend_status`, `remark`) VALUES " +
                    "(6, '08:55:00', '18:05:00', '2026-05-13', 0, '正常')," +
                    "(6, '09:10:00', '17:50:00', '2026-05-14', 1, '迟到10分钟')," +
                    "(6, '08:45:00', '18:30:00', '2026-05-15', 0, '正常')," +
                    "(7, '08:50:00', '18:10:00', '2026-05-13', 0, '正常')," +
                    "(7, '09:00:00', '18:00:00', '2026-05-14', 0, '正常')," +
                    "(7, '08:58:00', '18:02:00', '2026-05-15', 0, '正常')," +
                    "(8, '09:00:00', '18:00:00', '2026-05-13', 0, '正常')," +
                    "(8, '09:05:00', '17:55:00', '2026-05-14', 0, '正常')," +
                    "(8, '08:40:00', '18:20:00', '2026-05-15', 0, '正常')," +
                    "(9, '08:50:00', '18:00:00', '2026-05-13', 0, '正常')," +
                    "(9, '08:55:00', '18:10:00', '2026-05-14', 0, '正常')," +
                    "(9, '09:00:00', '18:00:00', '2026-05-15', 0, '正常')," +
                    "(10, '08:50:00', '18:05:00', '2026-05-13', 0, '正常')," +
                    "(10, '08:58:00', '18:02:00', '2026-05-14', 0, '正常')," +
                    "(10, '08:45:00', '18:15:00', '2026-05-15', 0, '正常')," +
                    "(11, '09:00:00', '18:00:00', '2026-05-13', 0, '正常')," +
                    "(11, '08:45:00', '18:30:00', '2026-05-14', 0, '正常')," +
                    "(11, '09:00:00', '18:00:00', '2026-05-15', 0, '正常')," +
                    "(12, '08:55:00', '18:05:00', '2026-05-13', 0, '正常')," +
                    "(12, '08:50:00', '18:10:00', '2026-05-14', 0, '正常')," +
                    "(12, '09:00:00', '18:00:00', '2026-05-15', 0, '正常')," +
                    "(13, '09:00:00', '18:00:00', '2026-05-13', 0, '正常')," +
                    "(13, '08:55:00', '18:10:00', '2026-05-14', 0, '正常')," +
                    "(13, '08:45:00', '18:30:00', '2026-05-15', 0, '正常')");

            // 插入请假数据
            jdbcTemplate.update("INSERT INTO `leave` (`emp_id`, `leave_type`, `start_date`, `end_date`, `leave_days`, `reason`, `audit_status`) VALUES " +
                    "(6, 1, '2026-05-20', '2026-05-21', 2.0, '家中有事', 0)," +
                    "(8, 2, '2026-05-18', '2026-05-18', 1.0, '身体不适', 1)," +
                    "(10, 3, '2026-05-25', '2026-05-27', 3.0, '年假休息', 0)," +
                    "(12, 1, '2026-05-19', '2026-05-19', 1.0, '处理私事', 2)");

            // 插入工资数据
            jdbcTemplate.update("INSERT INTO `salary` (`emp_id`, `year_month`, `base_salary`, `bonus`, `deduction`, `total_salary`, `remark`) VALUES " +
                    "(6, '2026-04', 8000.00, 500.00, 200.00, 8300.00, '全勤奖+绩效奖')," +
                    "(7, '2026-04', 7500.00, 300.00, 0.00, 7800.00, '全勤奖')," +
                    "(8, '2026-04', 7000.00, 400.00, 50.00, 7350.00, '迟到1次扣款')," +
                    "(9, '2026-04', 6500.00, 200.00, 0.00, 6700.00, '正常')," +
                    "(10, '2026-04', 9000.00, 1000.00, 0.00, 10000.00, '销售业绩奖')," +
                    "(11, '2026-04', 8500.00, 800.00, 100.00, 9200.00, '业绩达标')," +
                    "(12, '2026-04', 8000.00, 300.00, 0.00, 8300.00, '正常')," +
                    "(13, '2026-04', 7800.00, 200.00, 0.00, 8000.00, '正常')");

            // 插入公告数据
            jdbcTemplate.update("INSERT INTO `announcement` (`title`, `content`, `publisher_id`, `publish_time`, `priority`, `is_top`) VALUES " +
                    "('2026年端午节放假通知', '各位同事：根据国务院办公厅通知，2026年端午节放假安排为6月10日至6月12日，共3天。请各部门做好工作交接。祝大家节日快乐！', 1, '2026-05-10 09:00:00', 3, 1)," +
                    "('公司团建活动通知', '为增强团队凝聚力，公司计划于5月25日组织团建活动，地点为郊区拓展基地。请各部门积极报名参加！', 2, '2026-05-08 14:30:00', 2, 0)," +
                    "('技术部5月项目进度会', '请技术部全体成员于5月16日下午2点参加项目进度会议，地点为3楼会议室。', 2, '2026-05-12 10:00:00', 1, 0)," +
                    "('考勤管理制度更新', '公司考勤管理制度已更新，请各位同事查看附件了解详情。如有疑问请联系人事部。', 3, '2026-05-05 09:30:00', 1, 0)," +
                    "('财务部报销时间调整', '自本月起，财务报销时间调整为每周一、三、五下午，请各位同事合理安排报销时间。', 5, '2026-05-01 11:00:00', 2, 0)");

            log.info("数据库初始化完成！");
            return Result.success("数据库初始化成功！所有表和测试数据已创建，请刷新浏览器页面！");

        } catch (Exception e) {
            log.error("数据库初始化失败", e);
            return Result.fail("数据库初始化失败：" + e.getMessage());
        }
    }

    // ========== 临时更新数据库接口 - 添加 dept_id 字段 ==========
    @GetMapping("/update-db-add-dept-id")
    public Result<String> updateDbAddDeptId() {
        log.info("开始更新数据库，添加 dept_id 字段...");
        try {
            // 先检查字段是否已存在
            try {
                jdbcTemplate.queryForObject("SELECT dept_id FROM announcement LIMIT 1", Integer.class);
                log.info("dept_id 字段已存在，无需添加");
                return Result.success("dept_id 字段已存在，无需更新！");
            } catch (Exception e) {
                // 字段不存在，继续添加
            }

            // 添加 dept_id 字段
            jdbcTemplate.execute("ALTER TABLE `announcement` ADD COLUMN `dept_id` INT DEFAULT NULL COMMENT '部门ID(空表示全公司)' AFTER `is_top`");
            jdbcTemplate.execute("ALTER TABLE `announcement` ADD INDEX `idx_dept_id` (`dept_id`)");
            
            log.info("数据库更新成功！");
            return Result.success("数据库更新成功！dept_id 字段已添加，请刷新浏览器页面！");

        } catch (Exception e) {
            log.error("数据库更新失败", e);
            return Result.fail("数据库更新失败：" + e.getMessage());
        }
    }
}
